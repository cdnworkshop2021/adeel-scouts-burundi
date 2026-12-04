// Importer le moteur de tests utilisé par les autres règles d'accès du projet.
import { describe, expect, it } from 'vitest';
// Vérifier les mêmes fonctions que celles employées par le serveur du cockpit.
import { cockpitActions, cockpitBIF, branchSettingsSchema } from '@/lib/cockpit';
// Vérifier la règle de saisie financière utilisée aussi dans l'interface existante.
import { peutSaisir } from '@/lib/tresorerie';

// Tester séparément chaque règle de la première phase.
describe('Cockpit ADEEL — droits réels', () => {
  // Le Trésorier demeure le seul rôle autorisé à saisir une dépense.
  it('réserve la saisie des dépenses au Trésorier', () => {
    // Vérifier le rôle explicitement autorisé.
    expect(cockpitActions(['tresorier'], [], false).expense).toBe(true);
    // Vérifier que les rôles de consultation ne deviennent pas des saisissants.
    for (const role of ['admin', 'chef_groupe', 'maitre', 'cde', 'responsable_unite', 'soins']) {
      // Le cockpit ne propose pas la saisie à ces responsables.
      expect(cockpitActions([role], [], false).expense).toBe(false);
      // Le formulaire de trésorerie applique exactement la même restriction.
      expect(peutSaisir([role])).toBe(false);
    }
  });
  // Un responsable de branche ne gagne aucun accès transversal.
  it('limite la gestion aux unités affectées', () => {
    // Une seule affectation produit une seule branche gérable.
    expect(cockpitActions(['responsable_unite'], ['meute'], false).writable).toEqual(['meute']);
    // Sans affectation, aucune création de membre n'est disponible.
    expect(cockpitActions(['responsable_unite'], [], false).register).toBe(false);
  });
  // La consultation générale du CDE ne donne pas la gestion des membres.
  it('conserve le CDE en lecture des unités', () => {
    // Le registre reste accessible au CDE.
    expect(cockpitActions(['cde'], [], true).members).toBe(true);
    // Aucun bouton de création de membre n'est accordé automatiquement.
    expect(cockpitActions(['cde'], [], true).register).toBe(false);
  });
  // L'habilitation sociale est indépendante du seul rôle Maîtrise.
  it('exige la capacité SSI vérifiée', () => {
    // La Maîtrise sans habilitation ne reçoit pas le raccourci SSI.
    expect(cockpitActions(['maitre'], [], false).ssi).toBe(false);
    // L'habilitation vérifiée permet le raccourci social.
    expect(cockpitActions(['maitre'], [], true).ssi).toBe(true);
  });
  // Les réglages ne servent jamais à créer une nouvelle unité ou un rôle.
  it('refuse un identifiant de branche étranger', () => {
    // Le code inconnu est rejeté même avec des appellations valides.
    expect(branchSettingsSchema.safeParse({ unit_code: 'inconnue', name: 'Test', branch: 'Test', subgroup_label: 'Test', leader_name: '' }).success).toBe(false);
  });
  // Les montants BIF conservent la précision de PostgreSQL.
  it('préserve les montants supérieurs à la précision flottante', () => {
    // Vérifier la valeur complète après formatage français.
    expect(cockpitBIF('9007199254740993').replace(/\s/g, '')).toBe('9007199254740993BIF');
  });
});