'use strict';
function next(e,ids,round){const matches=[];for(let j=0;j<ids.length;j+=2){const a=ids[j],b=ids[j+1]||null;matches.push({id:`${round}-${j/2}`,a,b,winner:b?null:a,votes:{}});}e.bracket={round,matches,champion:null};}
function startBracket(e){if(e.bracket||e.players.length<2)throw Error('Invalid tournament');next(e,e.players.slice(),1);}
function confirmResult(e,player,match,winner){const b=e.bracket;if(!b||b.champion)return false;const m=b.matches.find(m=>m.id===match);if(!m||m.winner||!m.b||![m.a,m.b].includes(player)||![m.a,m.b].includes(winner))return false;m.votes[player]=winner;if(m.votes[m.a]===winner&&m.votes[m.b]===winner)m.winner=winner;if(b.matches.every(m=>m.winner)){const ids=b.matches.map(m=>m.winner);if(ids.length===1)b.champion=ids[0];else next(e,ids,b.round+1);}return true;}
module.exports={startBracket,confirmResult};
