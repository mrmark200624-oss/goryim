import * as battle from './battle.js';
import * as draw from './draw.js';
import * as kitchen from './kitchen.js';
import * as bomb from './bomb.js';
import * as grandpa from './grandpa.js';
import * as aura from './aura.js';

export const MODULES = { battle, draw, kitchen, bomb, grandpa, aura };
export const INFO = {
  battle: { name: 'Битва Дедов Морозов', rule: 'Телефон — джойстик. Столкни всех со льдины.' },
  draw: { name: 'Художник от слова худо', rule: 'Один рисует слово, остальные угадывают.' },
  kitchen: { name: 'Лови оливье!', rule: 'Води пальцем, лови еду, беги от трубы.' },
  bomb: { name: 'Мандарин-бомба', rule: 'Крикни слово на тему и кидай другому, пока не рвануло.' },
  grandpa: { name: 'Тихо, дед спит!', rule: 'Держи кнопку и крадись. Музыка стихла — замри.' },
  aura: { name: 'Фарм ауры', rule: 'Делай позы, могай соперников и стань Тру Адамом.' },
};
