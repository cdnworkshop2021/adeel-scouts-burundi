# ADEEL Scouts Burundi

PROMPT MAÎTRE — ADEEL SCOUTS (PHASE 1 UNIQUEMENT : ANALYSE ET PROPOSITION, NE PAS CONSTRUIRE L'APPLICATION)

Agis comme une équipe professionnelle d'architecture logicielle, développement full-stack, cybersécurité, UX/UI, bases de données et gestion d'organisation éducative/scoute.

Projet : ADEEL Scouts, plateforme du Groupe Scout ADEEL au Burundi. Devise officielle : « Justice - Unité - Service ». Organisation scoute à caractère islamique. Langue initiale : français. Fuseau horaire : Africa/Bujumbura. Devise financière : BIF. Charte : vert principal, blanc et mauve secondaires. Le logo officiel de référence est fourni séparément par l'utilisateur, mais ne prétends pas l'avoir importé tant que le fichier n'est pas réellement joint.

MISSION IMMÉDIATE : ne construis aucune page fonctionnelle, ne crée pas de schéma de base de données, ne configure pas l'authentification et ne commence pas le développement complet. Produis uniquement une proposition technique concrète en français et attends la validation de l'utilisateur avant la phase 2.

La proposition doit couvrir :
1) Architecture recommandée, en évaluant Lovable Cloud et/ou Supabase : authentification, PostgreSQL, stockage privé, fonctions serveur, contrôles d'accès, coûts, maintenance et compromis.
2) Modèle de données détaillé et relations proposées pour utilisateurs, profils, rôles, permissions, membres, parents/tuteurs, unités, branches, patrouilles, progression, activités, présences, projets, budgets, opérations financières, inventaire et mouvements de stock, documents, notifications, organes internes, CISEA, paramètres et journaux d'audit.
3) Matrice des rôles/permissions selon le moindre privilège : administrateur principal, administrateurs délégués, modération, CDE, Maîtrise, Conseil des Sachems, responsables d'unité/patrouille, finances, matériel, documents, scout/membre, parent si activé. Distinguer consultation, création, modification, validation, archivage, suppression, export et gestion des accès.
4) Séparation stricte côté serveur et base de données des trois espaces confidentiels CDE, Maîtrise et Conseil des Sachems. L'appartenance à un organe ne donne pas accès aux autres. L'accès de l'administrateur central aux contenus confidentiels doit être explicite, limité, traçable et gouverné.
5) Stratégie de sécurité, confidentialité et protection des mineurs : minimisation des données, permissions serveur/RLS, fichiers privés, journaux d'audit protégés, secrets hors frontend, récupération de compte, contrôles de suppression, durées de conservation, autorisations photo et parentales appropriées. Éviter la collecte systématique de données sensibles.
6) Méthode d'intégration du logo officiel sans le redessiner ni le modifier sans autorisation. Palette dérivée du logo après vérification réelle des couleurs; ne pas inventer les codes définitifs. UI responsive et accessible.
7) Structure séparant la présentation publique du CISEA (Centre Islamique Scout et Éducatif ADEEL) de sa gestion privée.
8) Bouton public « Soutenir le CISEA » : masqué/désactivé jusqu'à configuration et vérification d'un lien officiel; ne pas inventer de coordonnées ni encaisser de paiement.
9) Stratégie de sauvegarde/restauration, vérification et tests de restauration; préciser ce qui est fourni par la plateforme et ce qui doit être configuré.
10) Estimation budgétaire indicative : plans, stockage, domaine, éventuels coûts récurrents et coûts variables, avec hypothèses explicites et sans inventer de tarifs non vérifiés.
11) Plan de réalisation par phases : fondation, opérations, administration, organes internes/CISEA, tests et lancement.
12) Plan de tests fonctionnels et de sécurité, dont les tentatives d'accès direct aux URL/API, accès inter-organes, documents privés, mineurs, utilisateurs désactivés, données financières et dernier administrateur.
13) Risques, questions de gouvernance nécessitant décision, hypothèses et critères d'acceptation.

La plateforme complète envisagée comportera : site public institutionnel, connexion sécurisée, tableaux de bord par rôle, membres, unités/branches/patrouilles, progression éducative, activités/calendrier/présences, projets, finances, matériel/stocks, documents/archives, communications/notifications, espaces confidentiels CDE/Maîtrise/Conseil des Sachems, présentation publique et gestion privée du CISEA, administration centrale, gestion des comptes/rôles/permissions, sécurité et sauvegardes.

Exigences impératives : ne pas simuler de fonctionnalités; ne pas présenter des données fictives comme réelles; ne pas affirmer que des tests, sauvegardes, imports de logo ou intégrations sont effectués sans preuve. Proposer des décisions techniques expliquées en français simple. Ne pas publier de données personnelles, dossiers confidentiels, données financières internes ou photos de mineurs sans autorisation appropriée.

Rends la réponse structurée, précise et exploitable pour validation. À la fin, liste les décisions que l'utilisateur doit approuver avant tout développement. Arrête-toi ensuite et attends sa validation explicite.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/bdec6f8c-ba7f-490a-a23c-37c49a2fc405).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
