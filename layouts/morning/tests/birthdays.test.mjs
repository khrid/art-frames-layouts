import assert from 'node:assert/strict';
import {test} from 'node:test';
import {birthdays} from '../src/lib/dashboard.ts';

test('birthdays come from today’s titles in any calendar',()=>{
  const days=[{date:'2026-12-05',events:[{title:'🎂 Anniversaire de Lucie'},{title:'Dentiste'},{title:'Nolan’s birthday'}]},{date:'2026-12-06',events:[{title:'Anniversaire de mariage'}]}];
  assert.deepEqual(birthdays(days,'2026-12-05'),['Anniversaire de Lucie','Nolan’s birthday']);
  assert.deepEqual(birthdays(days,'2026-12-07'),[]);
});
