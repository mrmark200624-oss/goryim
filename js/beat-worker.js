import { render } from './beat.js';
onmessage = ({ data: [n, rate] }) => { const d = render(n, rate); postMessage(d, [d.buffer]); };
