# Documentation fonctionnelle - ERP Hospitalier (version jury)

## 1) Vue globale du systeme

### 1.1 Objectif produit
Le systeme couvre le cycle patient hospitalier de bout en bout:
- admission et orientation
- consultation et suivi medical
- prescription et dispensation pharmacie
- authentification securisee (QR + Face ID)
- messagerie metier securisee patient <-> support
- notifications et audit

Le projet est organise en 3 blocs:
- Frontend React (interface metier)
- Backend Laravel (API metier, securite, persistance)
- Service AI Face (verification biometrie)

### 1.2 Perimetre fonctionnel principal
- Gestion des utilisateurs, roles, permissions
- Gestion patient (profil, dossier medical, analyses/radios)
- Parcours medecin (patients, consultations, ordonnances)
- Parcours reception (creation patient, orientation, rendez-vous)
- Parcours pharmacie (stock, mouvements, dispensation)
- Parcours direction (KPIs hospitaliers)
- Parcours admin (pilotage global et securite)
- Authentification QR et Face ID avec controles stricts

### 1.3 Architecture logique (haut niveau)
1. Le frontend appelle les APIs REST securisees par Sanctum.
2. Le backend applique controle d acces via middleware role + checks metier internes.
3. Les operations critiques (stock, dispensation, admissions) passent en transaction DB.
4. La biometrie Face appelle le service AI via HTTP, avec politique anti fallback en prod.
5. Les traces sont historisees via audit logs.

---

## 2) Roles et permissions

### 2.1 Roles metier
- admin
- directeur
- medecin
- infirmiere
- infirmier
- receptionniste
- pharmacien
- patient

### 2.2 Matrice simplifiee des droits

| Domaine | Admin | Directeur | Medecin | Reception | Pharmacien | Infirmier(e) | Patient |
|---|---|---|---|---|---|---|---|
| Utilisateurs / roles | R/W | R | - | - | - | - | - |
| Dashboard pilotage | R | R | R (metier) | R (metier) | R (metier) | R (metier) | R (personnel) |
| Patients | R/W | R | R/W (patients lies) | R/W | R (lecture utile) | R (lecture utile) | R (soi) |
| Dossier medical | R/W | R | R/W | R (partiel) | R (selon parcours) | R | R (soi) |
| Rendez-vous | R/W | R | R/W | R/W | R | R | R (soi) |
| Admission / lits | R/W | R | R/W | R/W (restrictions sortie) | R | R/W (operationnel) | R (soi) |
| Orientation | R/W | R/W | R | R/W | R | R | R (suivi) |
| Pharmacie lecture | R | R | R clinique | R | R | R | R (ordonnance) |
| Pharmacie ecriture stock | R/W | - | - | - | R/W | - | - |
| Messagerie securisee | R/W | R | - (hors canal cible actuel) | R/W | R/W | R/W | R/W |
| Biometrie QR/Face | R config | R | R usage | R usage | R usage | R usage | R usage |
| Audit logs | R/W | R | R partiel | R partiel | R partiel | R partiel | - |

Note importante: la pharmacie en ecriture est volontairement limitee a admin + pharmacien.

---

## 3) Modules coeur detailles

### 3.1 Module Authentification et securite biometrie
Fonctions:
- Enrolement Face ID
- Refresh Face ID
- Face login
- QR session create/status/approve/exchange

Regles cle:
- Face ID fallback est desactive par defaut.
- Le fallback n est autorise que si TOUTES les conditions dev sont vraies:
  - environnement local
  - app.debug = true
  - option explicite allow_dev_fallback = true
- Si provider fallback detecte hors mode dev explicite, login/enrolement refuses (503).

Resultat securite:
- Pas de contournement silencieux en production.
- Parite stricte attendue entre backend biometrie et service AI.

### 3.2 Module Patients / Dossier medical
Fonctions:
- CRUD patient (selon role)
- Profil patient structure
- Dossier medical structure (allergies, antecedents, traitements, etc.)
- Upload et gestion analyses/radios

Points forts:
- Separation profil patient vs dossier medical clinique.
- Controles d acces selon role + relation medecin-patient.

### 3.3 Module Medecin (consultation et ordonnance)
Fonctions:
- Consultation patient
- Diagnostic / notes / traitement / suggestions IA
- Creation ordonnance avec lignes detaillees

Points forts:
- Lien consultation <-> ordonnance.
- Support ordonnance avec produits stock ou libelles libres.

### 3.4 Module Admission / Hospitalisation
Fonctions:
- Admission patient
- Affectation lit/chambre/service
- Historique d occupation lit
- Changement statut et sortie

Regles:
- Un lit occupe ne peut pas etre realloue.
- Reception peut gerer intake, mais pas valider sortie finale.
- Libere automatiquement le lit a la sortie.

### 3.5 Module Pharmacie
Fonctions:
- Catalogue produits
- Mouvements de stock (in/out/adjustment)
- Alertes stock faible
- Produits expires / bientot expires
- Dispensation ordonnance avec decrement stock atomique

Regles critiques:
- Ecriture stock reservee a admin/pharmacien.
- Verification role en middleware ET dans controller (defense in depth).
- Stock negatif interdit.
- Statut ordonnance evolue: pending -> partially_dispensed -> dispensed.

### 3.6 Module Direction / Admin
Direction:
- KPI occupation lits
- KPI admissions, rendez-vous, orientations
- KPI alertes stock et securite

Admin:
- Gestion utilisateurs et activation
- Assignation role
- Consultation audit

---

## 4) Systeme de messagerie

### 4.1 Objectif
Canal securise pour echanges patient <-> services support.

### 4.2 Portee actuelle des echanges
Paires autorisees:
- patient <-> receptionniste
- patient <-> infirmiere/infirmier
- patient <-> pharmacien

Paires non autorisees:
- canaux hors support patient (bloques par regles metier)

### 4.3 Capacites
- Conversations privees
- Messages statuts: sent, delivered, read
- Contexte metier optionnel:
  - ordonnance
  - appointment_details
  - care_note

### 4.4 Controle securite
- Controle strict des paires de roles autorisees
- Validation de payload contextuel (id ordonnance/rendez-vous existant)
- Acces conversation uniquement pour participants

---

## 5) Parcours utilisateurs complets

### 5.1 Parcours patient (du premier contact a la dispensation)
1. Reception cree ou retrouve le patient.
2. Reception oriente vers service/medecin.
3. Medecin consulte, enrichit dossier, cree ordonnance.
4. Pharmacie valide et dispense totalement ou partiellement.
5. Patient suit notifications et messages de suivi.
6. Si active, authentification QR/Face securisee pour acces.

### 5.2 Parcours receptionniste
1. Recherche patient ou creation profil.
2. Planification rendez-vous.
3. Orientation selon disponibilites.
4. Suivi files et statuts.
5. Communication patient via messagerie.

### 5.3 Parcours medecin
1. Acces a ses patients lies.
2. Consultation clinique + mise a jour dossier.
3. Prescription ordonnance.
4. Suivi notifications et historique.

### 5.4 Parcours pharmacien
1. Consultation ordonnances pending/partielles.
2. Verification stock et preparation.
3. Dispensation + mouvements de stock traces.
4. Surveillance ruptures et peremptions.

### 5.5 Parcours directeur
1. Lecture KPI globaux.
2. Analyse flux patients / lits / stocks.
3. Detection alertes securite et tension capacitaire.

### 5.6 Parcours admin
1. Gestion comptes et roles.
2. Activation/desactivation users.
3. Controle audit et gouvernance securite.

---

## 6) Synthese des regles metier

### 6.1 Regles securite
- Auth obligatoire sur endpoints proteges.
- Role middleware applique sur domaines sensibles.
- Journalisation audit des actions critiques.
- Face fallback interdit en prod par politique.

### 6.2 Regles cliniques
- Seuls roles cliniques autorises modifient dossier medical.
- Relation medecin-patient controle les acces de detail.
- Consultation peut generer ordonnance liee.

### 6.3 Regles pharmacie
- Ecriture stock: admin/pharmacien uniquement.
- Toute sortie de stock doit conserver stock_after >= 0.
- Dispensation ordonnance met a jour lignes + statut global ordonnance.

### 6.4 Regles hospitalisation
- Lit indisponible impossible a reattribuer.
- Sortie patient libere lit + historise fin d occupation.

### 6.5 Regles communication
- Canal reserve patient <-> support.
- Contextes metier valides et verifies.
- Confidentialite par appartenance conversation.

---

## 7) Ce qui a ete corrige (ecarts MCD / securite / coherence)

### 7.1 Correctifs critiques appliques
1. Face ID strict:
- fallback desactive par defaut
- fallback bloque hors mode dev explicite
- blocage en login et enrolement si provider fallback non autorise

2. Autorisation pharmacie alignee:
- routes lecture alignees sur roles cibles
- routes ecriture limitees a admin + pharmacien
- suppression de capacite ecriture receptionniste
- garde role ajoutee dans controller (double filet)

### 7.2 Correctifs structurels
- Retrait des modeles legacy PatientRecord et RendezVous.
- Migration de purge des tables legacy patient_records et rendez_vous.
- Conservation d un pont de compatibilite minimal via champs legacy sur appointments.

### 7.3 Correctifs qualite et robustesse
- Ajout tests backend de non regression:
  - blocage fallback Face hors dev explicite
  - interdiction gestion stock par receptionniste
- Ajout smoke tests frontend (routes privees principales).
- Optimisation chargement composant 3D via lazy loading.

### 7.4 Validation effectuee
- migrations + seed executes
- tests backend passes
- tests frontend passes
- build frontend passe

### 7.5 Risques residuels / priorites apres jury
1. Performance frontend:
- chunk 3D encore volumineux, optimisation supplementaire possible

2. Qualite securite dependances:
- audit npm a traiter progressivement selon criticite

3. Couverture tests:
- etendre couverture e2e metier complete (admission -> consultation -> pharmacie -> sortie)

---

## Conclusion
Le socle fonctionnel est coherent avec le MCD cible sur les flux critiques demandes.
Les deux exigences non negociables ont ete appliquees:
- Face ID strict sans fallback implicite en production
- Alignement strict des autorisations pharmacie

Le projet est presentable en soutenance sur un axe "processus hospitalier securise" avec preuves techniques (tests + validations).