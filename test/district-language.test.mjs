import test from 'node:test';
import assert from 'node:assert/strict';
import english from '../district/english.json' with {type:'json'};
import ukrainian from '../district/ukrainian.json' with {type:'json'};
import {masthead} from '../district/header.js';

test('Ukrainian covers the full mission and shared navigation dictionary',()=>{
 for(const source of Object.keys(english)){
  assert.ok(ukrainian[source]?.trim(),source);
  assert.doesNotMatch(ukrainian[source],/\p{Script=Arabic}/u,source);
 }
 const nav=masthead({lang:'uk',number:3,button:(_,label)=>label});
 for(const label of ['Головна','Завдання','Мої роботи','Учителю','До класу','3 / 8'])assert.ok(nav.includes(label),label);
});
