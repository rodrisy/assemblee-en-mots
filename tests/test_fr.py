"""Parsers and counting rules on invented people. ``python3.12 -m unittest discover -s tests -t .``"""

from __future__ import annotations

import unittest
from datetime import date
from types import SimpleNamespace

from fr.bills import Bill, Linker, fold
from fr.debates import parse_record
from fr.members import holds, parse_deputy
from fr.roll_calls import ABSTENTION, AGAINST, EXCUSED, FOR, kind_of, parse_roll_call
from fr.senate import parse_day
from fr.sides import MAJORITY, OPPOSITION, UNALIGNED, assembly_side, senate_side
from fr.stats import counts_for_stats, majority, share
from fr.wording import debate_names, is_stage_direction

NIL = {"@xsi:nil": "true"}


def mandate(kind, start, end=None, body="PO1", **more):
    return {"typeOrgane": kind, "legislature": "17", "dateDebut": start, "dateFin": end,
            "infosQualite": {"codeQualite": "Membre"}, "organes": {"organeRef": body}, **more}


def actor(*mandates):
    return {"uid": {"#text": "PA1"}, "etatCivil": {"ident": {"prenom": "Ada", "nom": "Exemple"}, "infoNaissance": {"villeNais": "ne pas lire"}},
            "profession": {"libelleCourant": "ne pas lire"}, "mandats": {"mandat": list(mandates) if len(mandates) > 1 else mandates[0]}}


def seat(start, took_office, end=None):
    return mandate("ASSEMBLEE", start, end, election={"lieu": {"departement": "Ain", "numDepartement": "01", "numCirco": "3"}},
                   mandature={"datePriseFonction": took_office, "causeFin": NIL})


class MemberTests(unittest.TestCase):
    def test_a_substitute_sits_from_taking_office_not_from_the_election(self):
        deputy = parse_deputy(actor(seat("2024-07-07", "2026-04-20")), 17)
        self.assertEqual(deputy.seats[0].start, date(2026, 4, 20))
        self.assertIsNone(deputy.seats[0].end_reason)

    def test_no_seat_no_deputy(self):
        self.assertIsNone(parse_deputy(actor(mandate("GP", "2024-07-19")), 17))

    def test_private_data_is_not_kept(self):
        self.assertNotIn("ne pas lire", repr(parse_deputy(actor(seat("2024-07-07", "2024-07-08")), 17)))

    def test_both_ends_of_a_period_count(self):
        span = parse_deputy(actor(seat("2024-07-07", "2024-07-08", "2025-01-10")), 17).seats[0]
        self.assertEqual([holds(span, date(2025, 1, day)) for day in (10, 11)], [True, False])


def voter(id_, proxy="false", **more):
    return {"acteurRef": id_, "parDelegation": proxy, **more}


def roll_call(**changes):
    votes = {"pours": {"votant": [voter("PA1"), voter("PA2", "true")]}, "contres": {"votant": voter("PA3")},
             "abstentions": None, "nonVotants": {"votant": voter("PA4", causePositionVote="PSE")}}
    return {"uid": "V1", "numero": "7", "dateScrutin": "2025-06-24", "seanceRef": "RU1", "typeVote": {"codeTypeVote": "SPO"},
            "sort": {"code": "adopté"}, "titre": "l'ensemble du projet  de loi X (première lecture).", "demandeur": {"texte": None},
            "objet": {"dossierLegislatif": None}, "miseAuPoint": {"contres": [None, {"votant": voter("PA1")}], "dysfonctionnement": {"pour": None}},
            "syntheseVote": {"nbrSuffragesRequis": "2", "decompte": {"pour": "2", "contre": "1", "abstentions": "0", "nonVotants": "1"}},
            "ventilationVotes": {"organe": {"groupes": {"groupe": {"organeRef": "PO1", "nombreMembresGroupe": "9", "vote": {"decompteNominatif": votes}}}}},
            **changes}


class RollCallTests(unittest.TestCase):
    def test_ballots_proxies_and_reasons(self):
        call = parse_roll_call(roll_call())
        self.assertEqual([(b.member, b.position, b.proxy, b.reason) for b in call.ballots],
                         [("PA1", FOR, False, None), ("PA2", FOR, True, None), ("PA3", AGAINST, False, None), ("PA4", EXCUSED, False, "presiding")])

    def test_a_correction_leaves_the_ballot_alone(self):
        call = parse_roll_call(roll_call())
        self.assertEqual((call.corrections, call.ballots[0].position), ((("PA1", AGAINST),), FOR))

    def test_a_deputy_votes_once(self):
        source = roll_call()
        source["ventilationVotes"]["organe"]["groupes"]["groupe"]["vote"]["decompteNominatif"]["contres"] = {"votant": voter("PA1")}
        with self.assertRaises(ValueError):
            parse_roll_call(source)

    def test_an_unknown_result_is_an_error(self):
        with self.assertRaises(KeyError):
            parse_roll_call(roll_call(sort={"code": "autre"}))

    def test_kinds_survive_the_typos_of_the_source(self):
        for title, kind in {"l'amendemement n° 3": "amendment", "l’amendement n° 3": "amendment", "le sous-amendmeent n° 4": "subamendment",
                            "l'aticle 6 du projet": "article", "l'ensemble de la proposition": "whole", "la motion de censure déposée": "censure",
                            "sur la motion de rejet préalable": "rejection", "la demande de suspension de séance": "procedure", "autre chose": "other"}.items():
            self.assertEqual(kind_of(title), kind, title)


class BillTests(unittest.TestCase):
    def setUp(self):
        title = "Proposition de loi relative aux écoles rurales"
        self.linker = Linker({id_: Bill(id_, title, None, None, {fold(title)}, {sitting}) for id_, sitting in (("D1", "S1"), ("D2", "S2"))})
        self.title = "l'amendement n° 2 de Mme X à l'article 3 de la proposition de loi relative aux écoles rurales (première lecture)."

    def test_the_sitting_settles_a_title_two_bills_share(self):
        self.assertEqual(self.linker.guess(self.title, "S2"), ("D2", "title_and_sitting"))

    def test_a_title_alone_is_not_enough(self):
        self.assertEqual(self.linker.guess(self.title, "S9"), (None, "no_match"))

    def test_the_source_wins(self):
        self.assertEqual(self.linker.link(SimpleNamespace(bill="D7", source_id="V1", title=self.title, sitting="S2")), ("D7", "official"))


def paragraph(order, member, body, code="PAROLE_GENERIQUE", role=""):
    return (f'<paragraphe ordre_absolu_seance="{order}" id_acteur="{member}" code_grammaire="{code}" {role}><orateurs><orateur>'
            f"<nom>M. {member}</nom><qualite/></orateur></orateurs><texte>{body}</texte></paragraphe>")


class DebateTests(unittest.TestCase):
    def test_an_interjection_does_not_end_a_speech_but_the_chair_does(self):
        record = f"""<compteRendu xmlns="http://schemas.assemblee-nationale.fr/referentiel"><uid>CR1</uid><seanceRef>RU1</seanceRef>
          <metadonnees><dateSeance>20250624150000000</dateSeance></metadonnees><contenu><point nivpoint="1"><texte>Écoles <italique>(suite)</italique></texte>
          {paragraph(1, "PA1", "Un<br/>deux")}{paragraph(2, "PA2", "Non !", "INTERRUPTION_1_10")}{paragraph(3, "PA1", "trois")}
          {paragraph(4, "PA3", "Merci.", role='roledebat="president"')}{paragraph(5, "PA1", "quatre")}{paragraph(6, "", "(Applaudissements)")}</point></contenu></compteRendu>"""
        found = parse_record(record.encode())
        self.assertEqual([(s.kind, s.member, s.text) for s in found],
                         [("speech", "PA1", "Un\ndeux\ntrois"), ("interjection", "PA2", "Non !"), ("chair", "PA3", "Merci."), ("speech", "PA1", "quatre")])
        self.assertEqual((found[0].debate, found[0].day), ("Écoles (suite)", date(2025, 6, 24)))


class StatsTests(unittest.TestCase):
    def test_a_tie_is_no_majority(self):
        self.assertEqual([majority({FOR: 3, AGAINST: 1}), majority({FOR: 2, ABSTENTION: 2}), majority({})], [FOR, None, None])

    def test_censure_is_left_out(self):
        self.assertEqual([counts_for_stats(method) for method in ("MOC", "SPO", "SPS")], [False, True, True])

    def test_no_share_of_nothing(self):
        self.assertEqual([share(1, 3), share(0, 0)], [33.3, None])


class Senate(unittest.TestCase):
    SITTING = """<cri:titreS1 id="a"><p>Budget</p></cri:titreS1>
      <cri:intervenant id="1" mat="00001A" nom="Mme Ada Exemple" qua=""><p><cri:orateurnom>Mme Ada Exemple.</cri:orateurnom> Je suis d\u2019accord.
      <cri:infoentreparentheses>(Applaudissements.)</cri:infoentreparentheses></p><p>Merci &amp; bravo.</p></cri:intervenant>
      <cri:titreS1 id="b"><p>Pr\u00e9sidence de M. X</p></cri:titreS1>
      <cri:intervenant id="2" mat="00002B" nom="M. Bob Exemple" qua=""><p><cri:orateurnom>M. Bob Exemple</cri:orateurnom>,
      <cri:orateurqualite>ministre du budget.</cri:orateurqualite> Non.</p></cri:intervenant>"""

    def test_blocks(self):
        first, second = parse_day("d20240131.xml", self.SITTING.encode())
        self.assertEqual((first.day, first.person, first.debate, first.role), (date(2024, 1, 31), "00001A", "Budget", ""))
        self.assertEqual(first.text, "Je suis d\u2019accord.\nMerci & bravo.")
        self.assertEqual((second.debate, second.role, second.text), ("Budget", "ministre du budget", "Non."))

    def test_both_encodings(self):
        for encoding in ("utf-8", "cp1252"):
            self.assertIn("d\u2019accord", parse_day("d20240131.xml", self.SITTING.encode(encoding))[0].text)


class Side(unittest.TestCase):
    def test_assembly(self):
        self.assertEqual(assembly_side("LR", "Opposition", 16, "2023-01-10"), OPPOSITION)
        self.assertEqual(assembly_side("HOR", "Minoritaire", 16, "2023-01-10"), MAJORITY)
        self.assertEqual(assembly_side("GDR", "Minoritaire", 14, "2013-01-10"), UNALIGNED)
        self.assertEqual(assembly_side("NI", None, 17, "2025-01-10"), UNALIGNED)
        self.assertEqual([assembly_side("DR", None, 17, day) for day in ("2024-10-07", "2024-10-08")], [OPPOSITION, MAJORITY])

    def test_senate_follows_the_government_not_the_party(self):
        self.assertEqual([senate_side("UMP", day) for day in ("2010-01-10", "2013-01-10", "2018-01-10", "2025-01-10")], [MAJORITY, OPPOSITION, OPPOSITION, MAJORITY])
        self.assertEqual([senate_side("SOC", day) for day in ("2010-01-10", "2013-01-10", "2018-01-10")], [OPPOSITION, MAJORITY, OPPOSITION])
        self.assertEqual(senate_side("UC", "2018-01-10"), UNALIGNED)


class WordingTests(unittest.TestCase):
    def test_stage_directions(self):
        for text in ("(Applaudissements sur les bancs du groupe HOR.", "(Le temps de parole étant écoulé, Mme la présidente coupe le micro de l’orateur.)",
                     "(Les membres du gouvernement se lèvent et applaudissent.", "(L’oratrice, émue, s’interrompt. – Mme Exemple applaudit également."):
            self.assertTrue(is_stage_direction(text), text)
        for text in ("(je cite) la loi", "Vous applaudissez (à tort) !", "(Applaudissements prolongés sur les bancs.H Puisque nous parlons, continuons.", "Il a dit (Applaudissements"):
            self.assertFalse(is_stage_direction(text), text)

    def test_one_name_per_debate(self):
        names = debate_names(["Budget – Santé"] * 3 + ["Budget - santé (suite)", "Motion de censure", "", None])
        self.assertEqual(names["Budget - santé (suite)"], "Budget – Santé")
        self.assertEqual(names["Motion de censure"], "Motions de censure")
        self.assertEqual((names[""], names[None]), ("", ""))


if __name__ == "__main__":
    unittest.main()
