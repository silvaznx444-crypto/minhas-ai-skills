const t=require('node:test'),a=require('node:assert'),N=require('../js/noites.js');
t('noites seguem a ordem e depois giram sem a estreia',()=>{a.equal(N.de(1),N.LISTA[0]);a.equal(N.de(5),N.LISTA[4]);a.equal(N.de(6),N.LISTA[1]);a.equal(N.de(9),N.LISTA[4]);for(let n=2;n<60;n++)a.notEqual(N.de(n),N.LISTA[0]);a.ok(N.de(0))});
