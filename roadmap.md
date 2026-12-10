# Notifications internes
- [x] Créer le registre PostgreSQL des notifications, le ciblage par rôle et l’état de lecture personnel.
- [x] Ajouter la cloche, le compteur de non lues et la page de suivi dans l’espace privé.
- [x] Permettre aux administrateurs de créer, modifier, archiver, restaurer et purger les notifications.
- [x] Alerter automatiquement les validateurs de dépenses et les responsables SSI habilités ; activation et textes administrables.
- [x] Ajouter les alertes d’activités d’unité et de changements de rôles, selon le choix confirmé.
- [x] Vérifier création, modification, lectures persistantes, corbeille/restauration, événements activité/SSI/rôle et refus d’accès SSI/création pour un responsable ; 19 tests réussis.

# Phase 1 — Cockpit du Chef de Groupe
- [x] Ajouter les douze indicateurs réels protégés et les quatre cartes de branches configurables depuis les paramètres.
- [x] Organiser huit actions rapides, conserver le profil et réserver la saisie des dépenses au Trésorier ; présences et rapports restent désactivés jusqu'à leurs phases respectives.
- [x] Vérifier le cockpit connecté avec un compte temporaire, les douze agrégats comparés aux registres réels, les accès d'un responsable de Meute et du Trésorier, les réglages restaurés et les formats ordinateur/téléphone ; 23 tests réussis.

# Corrections de sécurité sélectionnées
- [x] Limiter les coordonnées publiques à la fiche officielle et contrôler les nouvelles valeurs des dépenses.
- [x] Protéger les photos non publiées tout en conservant leur affichage public et leur gestion privée.
- [x] Vérifier les trois corrections (10 tests, scan ciblé et parcours connecté de masquage/restauration) et mettre à jour uniquement leurs signalements.

# Navigation privée et paramètres du site
- [x] Installer le menu latéral persistant, repliable et adapté aux accès réels.
- [x] Ajouter les coordonnées globales modifiables et centraliser les paramètres des dons.
- [x] Vérifier les permissions, l’enregistrement et la navigation sur ordinateur et téléphone (compte temporaire, refus d’écriture directe et déconnexion).

# Accès administrateur
- [x] Fermer les inscriptions publiques et conserver une connexion sécurisée.
- [x] Créer le compte principal Groupe Scout ADEEL et lui attribuer le rôle admin.
- [x] Ajouter l'espace d'administration pour inviter des comptes et attribuer les rôles.
- [x] Permettre de modifier l'identité du compte sans perdre ses droits.
- [x] Vérifier la connexion privée, l'enregistrement du profil, la liste des comptes et l'attribution des rôles.
- [ ] Activation par le lien reçu et confirmation d'un changement d'adresse : attend l'accès du groupe à sa boîte mail.

# Tableaux de bord par unité — étape suivante
- [x] Ajouter les affectations sécurisées des responsables aux quatre unités.
- [x] Afficher les effectifs et activités réels, globalement ou par unité autorisée.
- [x] Ajouter la gestion du registre des membres et des activités de chaque unité.
- [x] Vérifier les accès et le parcours de gestion connecté (9 tests, ajout puis relecture des données).

# Filtres et rapports des unités
- [ ] Filtrer les activités par période et statut, avec modification du statut.
- [ ] Exporter les membres en CSV uniquement pour une unité gérable.
- [ ] Générer les rapports PDF mensuels, semestriels et annuels, par unité ou consolidés selon les droits.
- [ ] Tester les filtres, les limites d’accès et les téléchargements avec un compte connecté.
# Gestion séparée des contenus publics
- [x] Espaces séparés : Textes (Qui sommes-nous, Vision, Mission, Valeurs, Principes), Actualités, Galerie — sans texte pré-enregistré.
- [x] Ajouter, modifier, masquer/afficher, corbeille avec restauration et suppression définitive après 30 jours.
- [x] Dernières actualités sur l'accueil, texte intégral sur la page Actualités ; Galerie sur sa propre page.
# Trésorerie (D9)
- [x] Dépenses en BIF avec double validation Trésorier/CDE, auteur jamais validateur (règle en base).
- [ ] Téléversement des pièces justificatives (référence texte en attendant).

# Social ADEEL et SSI — réalisation progressive
- [x] Page Social ADEEL avec textes saisis par l'administration ; affichage public et mobile vérifié.
- [x] Espace SSI confidentiel, habilitations spécifiques de la Maîtrise, campagnes et dossiers avec justificatifs.
- [ ] Vérifier le parcours privé de dépôt et de reconduction avec un compte connecté : session fournie expirée, renouvellement impossible sans compte correspondant ; 11 tests de règles réussis.
- [ ] Connexion des scouts par matricule et dépôt personnel des demandes : étape suivante après le registre SSI.
- [x] Formulaire public avec pièces privées, limité aux campagnes externes ouvertes ; demande test soumise et relue dans le registre SSI connecté.
