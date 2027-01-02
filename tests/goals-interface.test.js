import { compactCssForAssertions } from './helpers/css-source.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import React from 'react';
import TestRenderer from 'react-test-renderer';
import { renderToStaticMarkup } from 'react-dom/server';
import { build } from 'esbuild';
import { personalGoalCards } from '../src/goal-display.js';

const require = createRequire(import.meta.url);
const bundled = await build({
  entryPoints: ['src/Goals.jsx'],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  external: ['react', 'lucide-react'],
  write: false,
  logLevel: 'silent',
});
const module = { exports: {} };
new Function('module', 'exports', 'require', bundled.outputFiles[0].text)(
  module,
  module.exports,
  require,
);
const { GoalsPanel, GoalCards, GoalForm } = module.exports;
const props = {
  seller: { id: 1, name: 'Morgan' },
  services: [
    { id: 1, name: 'DMax' },
    { id: 2, name: 'Garantie' },
    { id: 3, name: 'FVD' },
  ],
  goals: {
    s1: { day: null, week: null, month: 50, revision: 'rev-1' },
    s2: { day: null, week: null, month: 0, revision: 'rev-2' },
  },
  stats: {
    day: { mineByService: [{ serviceId: 1, count: 3 }] },
    week: {
      mineByService: [
        { serviceId: 1, count: 15 },
        { serviceId: 2, count: 1 },
        { serviceId: 3, count: 2 },
      ],
    },
    month: { mineByService: [] },
  },
  workdays: [1, 2, 3, 4, 5],
  date: '2026-10-29',
  onEdit: () => {},
  onRetry: () => {},
};
const render = (component, p) => renderToStaticMarkup(React.createElement(component, p));

test('Objectifs du jour : cibles à 0 ou absentes cachées, cible atteinte conservée', () => {
  const html = render(GoalsPanel, props);
  assert.match(html, /<section class="panel goals-panel" id="objectifs"/);
  assert.match(html, /aria-label="Période des objectifs"/);
  assert.equal((html.match(/aria-pressed="true"/g) || []).length, 1);
  assert.equal((html.match(/aria-pressed="false"/g) || []).length, 2);
  assert.equal((html.match(/<article class="goal-card/g) || []).length, 1);
  assert.match(html, /aria-label="Modifier les objectifs DMax"/);
  assert.doesNotMatch(html, /Modifier les objectifs Garantie/);
  assert.doesNotMatch(html, /objectif FVD/);
  assert.doesNotMatch(
    html,
    /goal-period-context|Objectifs du jour|jeudi 29 octobre 2026|Vos ventes personnelles|Cibles du jour de 1 ou plus/,
  );
  const friday = render(GoalsPanel, { ...props, date: '2026-10-30' });
  assert.doesNotMatch(
    friday,
    /goal-period-context|Objectifs du jour|vendredi 30 octobre 2026|Vos ventes personnelles/,
  );
  assert.match(html, />Ventes</);
  assert.match(html, />Cible</);
  assert.match(html, /Dépassé de 1/);
  const reached = render(GoalsPanel, {
    ...props,
    stats: { ...props.stats, day: { mineByService: [{ serviceId: 1, count: 2 }] } },
  });
  assert.match(reached, /Objectif atteint/);
  assert.match(html, /role="progressbar"[^>]+aria-label="DMax, Aujourd’hui"/);
  assert.doesNotMatch(html, /Planning et calcul|Planning par défaut/);
  assert.match(html, /Ajouter/);
  const css = compactCssForAssertions(
    readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8'),
  );
  assert.match(css, /\.goals-grid\s*\{[^}]*grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
});

test('Objectifs de la semaine et du mois : seules les cibles positives, même atteintes', () => {
  for (const period of ['week', 'month']) {
    const rows = personalGoalCards(props.services, props.goals, props.date, props.workdays, period);
    const html = render(GoalCards, { rows, period, stats: props.stats, onEdit: props.onEdit });
    assert.equal((html.match(/<article class="goal-card/g) || []).length, 1);
    assert.match(html, /Modifier les objectifs DMax/);
    assert.doesNotMatch(
      html,
      /Modifier les objectifs Garantie|Définir un objectif FVD|Cible à 0|Cible à définir/,
    );
    assert.equal((html.match(/>Ventes<\/span>/g) || []).length, 1);
    assert.equal((html.match(/>Cible<\/span>/g) || []).length, 1);
    assert.equal((html.match(/role="progressbar"/g) || []).length, 1);
    if (period === 'week') assert.match(html, /Dépassé de 4/);
  }
  const missing = personalGoalCards(
    props.services,
    { s1: { month: 3 } },
    '2026-02-30',
    props.workdays,
    'week',
  );
  assert.deepEqual(missing, []);
  const large = render(GoalCards, {
    rows: personalGoalCards(
      props.services,
      { s1: { day: 9999 } },
      props.date,
      props.workdays,
      'month',
    ),
    period: 'month',
    stats: props.stats,
    onEdit: props.onEdit,
  });
  assert.match(large, /goal-figures has-long-values/); // les grands nombres restent lisibles sur mobile
  assert.match(large, /219 978/);
});

test('Objectifs : journée vide, aucun objectif, date invalide et lecture hors ligne', () => {
  const empty = render(GoalsPanel, { ...props, goals: {} });
  assert.match(empty, /Définir un objectif/);
  assert.match(empty, /Période des objectifs/);
  assert.match(empty, /Aucun objectif prévu aujourd’hui/);
  const rest = render(GoalsPanel, { ...props, date: '2026-11-01' });
  assert.match(rest, /Aucun objectif prévu aujourd’hui\./);
  assert.match(rest, /Pensez à ajouter vos objectifs\./);
  assert.doesNotMatch(rest, /Les services sans objectif sont masqués|Retrouvez tous les services/);
  const invalid = render(GoalsPanel, { ...props, date: '2026-02-30' });
  assert.match(invalid, /Les cibles du jour sont indisponibles/);
  assert.doesNotMatch(invalid, /Aucun objectif prévu aujourd’hui/);
  const unavailable = render(GoalsPanel, { ...props, stats: null, offline: true });
  assert.match(unavailable, /Lecture hors ligne/);
  assert.match(unavailable, /Ventes indisponibles/);
  assert.match(unavailable, /aria-label="Modifier les objectifs DMax"[^>]+disabled/);
  assert.match(unavailable, /aria-label="Aujourd’hui" aria-pressed="true"/);
  const defaultSchedule = render(GoalsPanel, { ...props, workdaysDefault: true });
  assert.doesNotMatch(defaultSchedule, /Planning par défaut|Planning et calcul/);
});

test('Formulaire : référence, aperçu des trois cibles, zéro et priorité mensuelle historique', () => {
  const html = render(GoalForm, {
    services: props.services,
    goals: { s1: { day: 4, week: 12, month: 0, revision: 'rev-1' } },
    workdays: props.workdays,
    date: props.date,
    initialServiceId: 1,
    onSave: () => {},
  });
  assert.match(html, /aria-label="Cible de référence"[^>]+value="12"/);
  assert.match(html, /<option value="week" selected="">Par semaine<\/option>/);
  assert.match(html, /Cible du jour/);
  assert.match(html, /Cible semaine/);
  assert.match(html, /Cible mois/);
  assert.doesNotMatch(html, /Ces quantités sont des objectifs à atteindre/);
  assert.doesNotMatch(html, /Supprimer l’objectif de ce service/);
  assert.doesNotMatch(html, /Planning et calcul/);
  const admin = render(GoalForm, {
    services: props.services,
    goals: props.goals,
    workdays: props.workdays,
    date: props.date,
    onSave: () => {},
    showPlanning: true,
  });
  assert.match(admin, /Planning et calcul/);
  assert.match(admin, /Jours travaillés/);
});

const nodeText = (node) =>
  typeof node === 'string'
    ? node
    : !node
      ? ''
      : Array.isArray(node)
        ? node.map(nodeText).join('')
        : nodeText(node.children);
const { act } = TestRenderer;
const clickPeriod = async (tree, label) =>
  act(async () => tree.root.findByProps({ 'aria-label': label }).props.onClick());

test('Mes objectifs : basculer jour, semaine et mois, puis gérer les objectifs masqués', async () => {
  const edits = [],
    custom = {
      ...props,
      services: [...props.services, { id: 4, name: 'Petit objectif' }],
      goals: { ...props.goals, s4: { month: 2 } },
      onEdit: (id) => edits.push(id),
    };
  let tree;
  try {
    await act(async () => {
      tree = TestRenderer.create(React.createElement(GoalsPanel, custom));
    });
    const cards = () => tree.root.findAllByType('article').map(nodeText).join(' | ');
    assert.match(cards(), /DMax/);
    assert.doesNotMatch(cards(), /Garantie|FVD|Petit objectif/);
    await clickPeriod(tree, 'Cette semaine');
    assert.match(cards(), /DMax/);
    assert.doesNotMatch(cards(), /Garantie|FVD|Petit objectif/);
    assert.match(nodeText(tree.toJSON()), /Dépassé de 4/);
    assert.doesNotMatch(
      nodeText(tree.toJSON()),
      /Objectifs de la semaine|Du 26 octobre|Vos ventes personnelles/,
    );
    await clickPeriod(tree, 'Ce mois');
    assert.match(cards(), /DMax/);
    assert.match(cards(), /Petit objectif/);
    assert.doesNotMatch(cards(), /Garantie|FVD/);
    assert.doesNotMatch(
      nodeText(tree.toJSON()),
      /Objectifs du mois|octobre 2026|Vos ventes personnelles/,
    );
    assert.doesNotMatch(nodeText(tree.toJSON()), /Tous les services sont affichés/);
    const manage = tree.root.findAllByType('button').find((x) => nodeText(x).includes('Ajouter'));
    assert(manage);
    await act(async () => manage.props.onClick());
    assert.deepEqual(edits, [2]);
    await act(async () => {
      tree.update(React.createElement(GoalsPanel, { ...custom, goals: { s2: { month: 0 } } }));
    });
    assert.equal(tree.root.findAllByType('article').length, 0);
    assert.match(nodeText(tree.toJSON()), /Aucun objectif prévu ce mois-ci/);
    await clickPeriod(tree, 'Cette semaine');
    assert.match(nodeText(tree.toJSON()), /Aucun objectif prévu cette semaine/);
    await clickPeriod(tree, 'Aujourd’hui');
    assert.match(nodeText(tree.toJSON()), /Aucun objectif prévu aujourd’hui/);
    await act(async () => {
      tree.update(React.createElement(GoalsPanel, { ...custom, date: '2026-02-30' }));
    });
    for (const [label, phrase] of [
      ['Aujourd’hui', 'Les cibles du jour'],
      ['Cette semaine', 'Les cibles de la semaine'],
      ['Ce mois', 'Les cibles du mois'],
    ]) {
      await clickPeriod(tree, label);
      assert.match(nodeText(tree.toJSON()), new RegExp(`${phrase} sont indisponibles`));
    }
  } finally {
    if (tree) await act(async () => tree.unmount());
  }
});

test('Les sélecteurs de période restent sans bandeau de titre, dates ou description', async () => {
  let tree;
  try {
    await act(async () => {
      tree = TestRenderer.create(React.createElement(GoalsPanel, { ...props, date: '2026-11-02' }));
    });
    for (const label of ['Aujourd’hui', 'Cette semaine', 'Ce mois']) {
      await clickPeriod(tree, label);
      const content = nodeText(tree.toJSON());
      assert.doesNotMatch(
        content,
        /Objectifs du jour|Objectifs de la semaine|Objectifs du mois|Du 2 novembre au 8 novembre 2026|Vos ventes personnelles depuis/,
      );
      assert(tree.root.findByProps({ 'aria-label': label }).props['aria-pressed']);
    }
  } finally {
    if (tree) await act(async () => tree.unmount());
  }
});

test('Formulaire vendeur : minimum visible, référence protégée et contrôle avant appel', async () => {
  const goals = {
    s1: {
      day: null,
      week: null,
      month: 50,
      revision: 'rev-minimum-001',
      minimum: { period: 'month', amount: 20 },
      personal: { period: 'month', amount: 50 },
    },
  };
  const html = render(GoalForm, {
    services: props.services,
    goals,
    workdays: props.workdays,
    date: props.date,
    initialServiceId: 1,
    onSave: () => {},
  });
  assert.match(html, /Minimum administrateur : 20 par mois/);
  assert.doesNotMatch(html, /aria-label="Période de référence"[^>]*disabled/);
  assert.match(html, /aria-label="Cible de référence"[^>]+min="20"/);
  assert.doesNotMatch(html, /Supprimer l’objectif de ce service/);
  let tree;
  const saves = [];
  try {
    await act(async () => {
      tree = TestRenderer.create(
        React.createElement(GoalForm, {
          services: props.services,
          goals,
          workdays: props.workdays,
          date: props.date,
          initialServiceId: 1,
          onSave: async (v) => saves.push(v),
        }),
      );
    });
    const input = () => tree.root.findByProps({ 'aria-label': 'Cible de référence' }),
      submit = () => tree.root.findByType('form').props.onSubmit({ preventDefault() {} });
    await act(async () => input().props.onChange({ target: { value: '19' } }));
    await act(async () => submit());
    assert.match(nodeText(tree.toJSON()), /Respectez le minimum/);
    assert.equal(saves.length, 0);
    assert.doesNotMatch(nodeText(tree.toJSON()), /Réessayer|Annuler la saisie non enregistrée/);
    await act(async () => input().props.onBlur());
    assert.equal(input().props.value, '20');
    await act(async () => input().props.onChange({ target: { value: '20' } }));
    await act(async () => submit());
    assert.equal(saves.length, 1);
    assert.deepEqual(saves[0].values, { day: null, week: null, month: 20 });
  } finally {
    if (tree) await act(async () => tree.unmount());
  }
});

test('Formulaire admin : minimum distinct de la cible personnelle et consultation sans changement de référence', async () => {
  const goals = {
    s1: {
      day: null,
      week: null,
      month: 50,
      revision: 'rev-minimum-001',
      minimum: { period: 'month', amount: 20 },
      personal: { period: 'month', amount: 50 },
    },
  };
  const p = {
    services: props.services,
    goals,
    workdays: props.workdays,
    date: props.date,
    initialServiceId: 1,
    admin: true,
    showPlanning: true,
  };
  const html = render(GoalForm, { ...p, onSave: () => {} });
  assert.match(html, /CIBLE MINIMALE/);
  assert.match(html, /OBJECTIF ACTUEL DU VENDEUR :/);
  assert.doesNotMatch(html, /Cible personnelle actuelle/);
  assert.match(html, /aria-label="Cible de référence"[^>]+value="20"/);
  assert.match(html, /plus de poids le samedi, puis le lundi et le vendredi/);
  assert.doesNotMatch(html, /<details[^>]*class="goal-form-details"[^>]*open/);
  assert.match(html, /Une cible journalière demande la même quantité/);
  const old = Object.getOwnPropertyDescriptor(globalThis, 'window');
  let tree,
    confirmed = false;
  const saves = [];
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: { confirm: () => confirmed },
  });
  try {
    await act(async () => {
      tree = TestRenderer.create(
        React.createElement(GoalForm, { ...p, onSave: async (v) => saves.push(v) }),
      );
    });
    await act(async () =>
      tree.root
        .findByProps({ 'aria-label': 'Période de référence' })
        .props.onChange({ target: { value: 'week' } }),
    );
    assert.equal(
      tree.root.findByProps({ 'aria-label': 'Période de référence' }).props.value,
      'week',
      'la sélection consulte l’équivalent',
    );
    assert.equal(saves.length, 0);
    confirmed = true;
    await act(async () =>
      tree.root
        .findByProps({ 'aria-label': 'Période de référence' })
        .props.onChange({ target: { value: 'week' } }),
    );
    assert.match(nodeText(tree.toJSON()), /Référence conservée : 20 par mois/);
    assert.equal(
      tree.root.findByProps({ 'aria-label': 'Cible de référence' }).props.readOnly,
      undefined,
    );
    const submit = () => tree.root.findByType('form').props.onSubmit({ preventDefault() {} });
    await act(async () => submit());
    assert.equal(saves.length, 0, 'consulter ne sauvegarde pas une nouvelle référence');
  } finally {
    if (tree) await act(async () => tree.unmount());
    if (old) Object.defineProperty(globalThis, 'window', old);
    else delete globalThis.window;
  }
});

test('Admin : cible vendeur et calculs actualisés sans augmenter le minimum', async () => {
  const base = {
    services: props.services,
    workdays: props.workdays,
    date: props.date,
    initialServiceId: 1,
    admin: true,
    onSave: async () => {
      throw Error('Aucune écriture attendue');
    },
  };
  const entry = (amount) => ({
    day: null,
    week: null,
    month: amount,
    revision: `seller-revision-${amount}`,
    minimum: { period: 'month', amount: 20 },
    personal: { period: 'month', amount },
  });
  let tree;
  try {
    await act(async () => {
      tree = TestRenderer.create(
        React.createElement(GoalForm, { ...base, goals: { s1: entry(20) } }),
      );
    });
    const current = () => tree.root.findByProps({ 'aria-label': 'Objectif actuel du vendeur' });
    assert.equal(
      tree.root.findAllByProps({ 'aria-label': 'Objectif actuel du vendeur' }).length,
      0,
      'masqué lorsque la cible égale le minimum',
    );
    await act(async () => {
      tree.update(React.createElement(GoalForm, { ...base, goals: { s1: entry(30) } }));
    });
    assert.match(nodeText(current()), /30 par mois/);
    const cells = current().findByProps({ className: 'goal-preview-grid' }).findAllByType('strong');
    assert.equal(nodeText(cells[2]), '30');
    assert.equal(tree.root.findByProps({ 'aria-label': 'Cible de référence' }).props.value, '20');
    await act(async () =>
      tree.root
        .findByProps({ 'aria-label': 'Cible de référence' })
        .props.onChange({ target: { value: '25' } }),
    );
    await act(async () => {
      tree.update(React.createElement(GoalForm, { ...base, goals: { s1: entry(40) } }));
    });
    assert.match(nodeText(current()), /40 par mois/);
    assert.equal(
      tree.root.findByProps({ 'aria-label': 'Cible de référence' }).props.value,
      '25',
      'une saisie admin en cours ne doit pas être écrasée',
    );
  } finally {
    if (tree) await act(async () => tree.unmount());
  }
});

test('Admin simplifié : objectif en lecture seule, minimum séparé, équivalences toujours visibles', async () => {
  let tree;
  try {
    await act(async () => {
      tree = TestRenderer.create(
        React.createElement(GoalForm, {
          services: props.services,
          goals: {
            s1: {
              month: 50,
              day: null,
              week: null,
              revision: 'simple-revision',
              minimum: { period: 'month', amount: 20 },
            },
          },
          workdays: props.workdays,
          date: props.date,
          admin: true,
          onSave: async () => {},
        }),
      );
    });
    assert.match(
      nodeText(tree.root.findByProps({ 'aria-label': 'Objectif actuel du vendeur' })),
      /50 par mois/,
    );
    assert.match(
      nodeText(tree.root.findByProps({ className: 'admin-goal-minimum-editor' })),
      /Objectif minimum/,
    );
    assert.equal(tree.root.findByProps({ 'aria-label': 'Cible de référence' }).props.value, '20');
    assert.equal(tree.root.findByProps({ className: 'admin-minimum-equivalents' }).type, 'section');
    assert.equal(
      tree.root.findByProps({ className: 'admin-minimum-equivalents' }).findAllByType('summary')
        .length,
      0,
    );
    assert.doesNotMatch(nodeText(tree.toJSON()), /Ces quantités sont des objectifs à atteindre/);
    assert.match(
      nodeText(tree.root.findByProps({ className: 'admin-minimum-equivalents' })),
      /Objectifs calculés par/,
    );
    assert.doesNotMatch(nodeText(tree.toJSON()), /Voir les équivalences du minimum/);
    assert.equal(tree.root.findAllByProps({ className: 'goal-form-intro' }).length, 0);
    assert.match(
      nodeText(tree.toJSON()),
      /Le vendeur peut choisir une cible supérieure, mais jamais inférieure/,
    );
  } finally {
    if (tree) await act(async () => tree.unmount());
  }
});

test('Admin : objectif actuel visible seulement au-dessus du minimum administrateur', async () => {
  const base = {
    services: props.services,
    workdays: props.workdays,
    date: props.date,
    initialServiceId: 1,
    admin: true,
    onSave: async () => {},
  };
  const entry = (amount) => ({
    month: amount,
    day: null,
    week: null,
    revision: `conditional-${amount}`,
    minimum: { period: 'month', amount: 20 },
    personal: { period: 'month', amount },
  });
  let tree;
  try {
    const update = async (goals) =>
      act(async () => {
        const el = React.createElement(GoalForm, { ...base, goals });
        if (tree) tree.update(el);
        else tree = TestRenderer.create(el);
      });
    const count = () =>
      tree.root.findAllByProps({ 'aria-label': 'Objectif actuel du vendeur' }).length;
    await update({});
    assert.equal(count(), 0, 'aucun objectif');
    await update({ s1: entry(20) });
    assert.equal(count(), 0, 'minimum seul');
    await update({ s1: entry(50) });
    assert.equal(count(), 1, 'hausse personnelle');
    await update({ s1: entry(20) });
    assert.equal(count(), 0, 'retour au minimum');
    await update({ s1: { month: 50, day: null, week: null, revision: 'without-minimum' } });
    assert.equal(count(), 0, 'aucun minimum de comparaison');
    assert.equal(
      tree.root.findAllByProps({ className: 'admin-goal-minimum-editor' }).length,
      1,
      'le minimum reste modifiable',
    );
  } finally {
    if (tree) await act(async () => tree.unmount());
  }
});

test('Suppression objectif : bouton réservé à l’administrateur, absent chez le vendeur', () => {
  const base = {
    services: props.services,
    workdays: props.workdays,
    date: props.date,
    onSave() {},
  };
  for (const goals of [
    { s1: { month: 30 } },
    {
      s1: {
        month: 50,
        minimum: { period: 'month', amount: 20 },
        personal: { period: 'month', amount: 50 },
      },
    },
  ]) {
    assert.doesNotMatch(render(GoalForm, { ...base, goals }), /Supprimer l’objectif de ce service/);
    assert.match(
      render(GoalForm, { ...base, goals, admin: true }),
      /Supprimer l’objectif de ce service/,
    );
  }
});

test('Ajout : période sélectionnée transmise et initialisée sans remplacer une référence existante', async () => {
  for (const [period, label] of [
    ['day', 'Aujourd’hui'],
    ['week', 'Cette semaine'],
    ['month', 'Ce mois'],
  ]) {
    let tree;
    const calls = [];
    try {
      await act(async () => {
        tree = TestRenderer.create(
          React.createElement(GoalsPanel, {
            ...props,
            goals: {},
            onEdit: (...args) => calls.push(args),
          }),
        );
      });
      await clickPeriod(tree, label);
      const button = tree.root
        .findAllByType('button')
        .find((x) => x.props.className === 'goal-manage');
      await act(async () => button.props.onClick());
      assert.deepEqual(calls, [[1, period]]);
    } finally {
      if (tree) await act(async () => tree.unmount());
    }
    const html = render(GoalForm, {
      ...props,
      goals: {},
      initialPeriod: period,
      onSave: async () => {},
    });
    assert.match(html, new RegExp(`<option value="${period}" selected="">`));
  }
  const existing = render(GoalForm, { ...props, initialPeriod: 'week', onSave: async () => {} });
  assert.match(
    existing,
    /<option value="month" selected="">/,
    'une cible existante garde sa véritable période',
  );
});

test('Cible zéro ou effacée : retrait automatique sans message de cible manquante', async () => {
  for (const admin of [false, true])
    for (const amount of ['0', '']) {
      let tree;
      const saved = [];
      const goals = {
        s1: {
          day: null,
          week: null,
          month: 30,
          revision: 'remove-zero-001',
          ...(admin
            ? {
                minimum: { period: 'month', amount: 20 },
                personal: { period: 'month', amount: 30 },
              }
            : {}),
        },
      };
      try {
        await act(async () => {
          tree = TestRenderer.create(
            React.createElement(GoalForm, {
              ...props,
              goals,
              admin,
              onSave: async (body) => {
                saved.push(body);
                return { goals: { s1: { ...body.values, revision: 'remove-zero-002' } } };
              },
            }),
          );
        });
        await act(async () =>
          tree.root
            .findByProps({ 'aria-label': 'Cible de référence' })
            .props.onChange({ target: { value: amount } }),
        );
        await act(async () => tree.root.findByType('form').props.onSubmit({ preventDefault() {} }));
        assert.equal(saved.length, 1);
        assert.deepEqual(saved[0].values, { day: null, week: null, month: null });
        assert.doesNotMatch(
          nodeText(tree.toJSON()),
          /Indiquez une cible|Enregistrement non confirmé/,
        );
        assert.match(nodeText(tree.toJSON()), /Objectif supprimé/);
      } finally {
        if (tree) await act(async () => tree.unmount());
      }
    }
});

test('Cartes vertes : seuil atteint, dépassement, période et correction des ventes', async () => {
  const rows = [
    {
      service: { id: 1, name: 'DMAX' },
      configured: true,
      targets: { day: 2, week: 10, month: 40 },
    },
  ];
  let tree;
  try {
    const stats = (n) => ({
      day: { mineByService: [{ serviceId: 1, count: n }] },
      week: { mineByService: [{ serviceId: 1, count: 4 }] },
    });
    const update = async (n, period = 'day', custom = stats(n)) =>
      act(async () => {
        const el = React.createElement(GoalCards, {
          rows,
          period,
          stats: custom,
          onEdit: () => {},
        });
        if (tree) tree.update(el);
        else tree = TestRenderer.create(el);
      });
    const green = () => tree.root.findByType('article').props.className.includes('is-reached');
    await update(1);
    assert.equal(green(), false);
    await update(2);
    assert.equal(green(), true);
    await update(3);
    assert.equal(green(), true);
    await update(1);
    assert.equal(green(), false, 'annulation : la carte redevient neutre');
    await update(3, 'week');
    assert.equal(green(), false, 'la période sélectionnée détermine la réussite');
    await update(3, 'day', null);
    assert.equal(green(), false, 'ventes indisponibles : aucune réussite inventée');
  } finally {
    if (tree) await act(async () => tree.unmount());
  }
  const css = compactCssForAssertions(
    readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8'),
  );
  assert.match(css, /\.goal-card\.is-reached\s*\{[^}]*background:#e8f5e9/);
  assert.match(css, /\[data-theme='dark'\] \.goal-card\.is-reached\s*\{[^}]*background:#263e2d/);
});

test('Référence 10 par mois : consulter semaine et jour ne convertit jamais la référence', async () => {
  for (const admin of [false, true]) {
    let tree;
    const saves = [];
    try {
      await act(async () => {
        tree = TestRenderer.create(
          React.createElement(GoalForm, {
            ...props,
            admin,
            goals: {},
            initialPeriod: 'month',
            onSave: async (body) => {
              saves.push(body);
              return { goals: { s1: { ...body.values, revision: 'preserved-month-001' } } };
            },
          }),
        );
      });
      const input = () => tree.root.findByProps({ 'aria-label': 'Cible de référence' });
      const choose = async (value) =>
        act(async () =>
          tree.root
            .findByProps({ 'aria-label': 'Période de référence' })
            .props.onChange({ target: { value } }),
        );
      await act(async () => input().props.onChange({ target: { value: '10' } }));
      await choose('week');
      assert.equal(input().props.readOnly, undefined);
      assert.notEqual(input().props.value, '10');
      await act(async () => tree.root.findByType('form').props.onSubmit({ preventDefault() {} }));
      assert.equal(saves.length, 1);
      assert.deepEqual(saves[0].values, { day: null, week: null, month: 10 });
      await choose('day');
      await choose('month');
      assert.equal(input().props.value, '10');
      assert.equal(input().props.readOnly, undefined);
      await act(async () => tree.root.findByType('form').props.onSubmit({ preventDefault() {} }));
      assert.equal(saves.length, 1);
    } finally {
      if (tree) await act(async () => tree.unmount());
    }
  }
  for (const f of ['src/Goals.jsx', 'src/App.jsx'])
    assert.doesNotMatch(readFileSync(new URL('../' + f, import.meta.url), 'utf8'), /jours fériés/i);
});

test('Modifier un équivalent semaine crée la nouvelle référence sans écriture lors de la sélection', async () => {
  for (const admin of [false, true]) {
    let tree;
    const saves = [];
    try {
      const goals = {
        s1: {
          day: null,
          week: null,
          month: 10,
          revision: 'equivalent-edit-001',
          minimum: { period: 'month', amount: 10 },
        },
      };
      await act(async () => {
        tree = TestRenderer.create(
          React.createElement(GoalForm, {
            ...props,
            admin,
            goals,
            onSave: async (body) => {
              saves.push(body);
              return { goals: { s1: { ...body.values, revision: 'equivalent-edit-002' } } };
            },
          }),
        );
      });
      const input = () => tree.root.findByProps({ 'aria-label': 'Cible de référence' });
      await act(async () =>
        tree.root
          .findByProps({ 'aria-label': 'Période de référence' })
          .props.onChange({ target: { value: 'week' } }),
      );
      assert.equal(saves.length, 0);
      assert.notEqual(input().props.value, '10');
      assert(!input().props.readOnly);
      await act(async () => input().props.onChange({ target: { value: '5' } }));
      await act(async () => tree.root.findByType('form').props.onSubmit({ preventDefault() {} }));
      assert.equal(saves.length, 1);
      assert.deepEqual(saves[0].values, { day: null, week: 5, month: null });
      assert.match(nodeText(tree.toJSON()), /Référence conservée : 5 par semaine/);
    } finally {
      if (tree) await act(async () => tree.unmount());
    }
  }
});

test('Cibles calculées éditables : modifier une case recalcule et enregistre sa nouvelle référence', async () => {
  for (const admin of [true, false]) {
    let tree;
    const saves = [];
    try {
      await act(async () => {
        tree = TestRenderer.create(
          React.createElement(GoalForm, {
            ...props,
            admin,
            goals: { s1: { month: 10, week: null, day: null, revision: 'direct-target-001' } },
            onSave: async (body) => {
              saves.push(body);
              return { goals: { s1: { ...body.values, revision: 'direct-target-002' } } };
            },
          }),
        );
      });
      const field = (label) => tree.root.findByProps({ 'aria-label': label });
      await act(async () => field('Cible semaine').props.onChange({ target: { value: '5' } }));
      assert.equal(field('Cible semaine').props.value, '5');
      assert.notEqual(field('Cible mois').props.value, 10);
      await act(async () => tree.root.findByType('form').props.onSubmit({ preventDefault() {} }));
      assert.equal(saves.length, 1);
      assert.deepEqual(saves[0].values, { day: null, week: 5, month: null });
    } finally {
      if (tree) await act(async () => tree.unmount());
    }
  }
});

test('Vendeur : trois champs avec minimum, refus avant sauvegarde et correction au blur', async () => {
  for (const label of ['Cible du jour', 'Cible semaine', 'Cible mois']) {
    let tree;
    const saves = [];
    try {
      await act(async () => {
        tree = TestRenderer.create(
          React.createElement(GoalForm, {
            ...props,
            goals: {
              s1: {
                day: null,
                week: null,
                month: 20,
                revision: 'all-minimum-001',
                minimum: { period: 'month', amount: 20 },
              },
            },
            onSave: async (body) => {
              saves.push(body);
              return { goals: { s1: { ...body.values, revision: 'all-minimum-002' } } };
            },
          }),
        );
      });
      const field = () => tree.root.findByProps({ 'aria-label': label });
      const floor = field().props.min;
      assert(floor > 0);
      await act(async () => field().props.onChange({ target: { value: String(floor - 1) } }));
      await act(async () => tree.root.findByType('form').props.onSubmit({ preventDefault() {} }));
      assert.equal(saves.length, 0);
      assert.match(nodeText(tree.toJSON()), /Respectez le minimum/);
      await act(async () => field().props.onBlur());
      assert.equal(field().props.value, String(floor));
    } finally {
      if (tree) await act(async () => tree.unmount());
    }
  }
  const html = render(GoalForm, {
    ...props,
    admin: true,
    goals: { s1: { month: 20, minimum: { period: 'month', amount: 20 } } },
    onSave: () => {},
  });
  assert.match(html, /aria-label="Cible semaine"[^>]*min="0"/);
});
