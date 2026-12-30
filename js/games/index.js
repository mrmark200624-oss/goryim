import * as battle from './battle.js';
import * as impostor from './impostor.js';
import * as kitchen from './kitchen.js';
import * as bomb from './bomb.js';
import * as grandpa from './grandpa.js';
import * as aura from './aura.js';

export const MODULES = { battle, impostor, kitchen, bomb, grandpa, aura };
export const INFO = {
  battle: { name: 'Битва Дедов Морозов', rule: 'Телефон — джойстик. Столкни всех со льдины.' },
  impostor: { name: 'Кто тут самозванец', rule: 'Все знают слово, один нет. Рисуйте по линии и вычислите его.' },
  kitchen: { name: 'Кухня горит', rule: 'Ори свою команду: нужная кнопка на чужом телефоне.' },
  bomb: { name: 'Мандарин-бомба', rule: 'Крикни слово на тему и кидай другому, пока не рвануло.' },
  grandpa: { name: 'Тихо, дед спит!', rule: 'Держи кнопку и крадись. Дед открыл глаза — замри.' },
  aura: { name: 'Фарм ауры', rule: 'Лови момент, могай соперников и стань Тру Адамом.' },
};
