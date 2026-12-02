function renderDiveReview(entries, questions) {
  const list=document.getElementById('review');
  list.replaceChildren();
  const byQuestion=new Map(questions.map(q=>[q.q,q]));
  for(const entry of entries){
    const question=byQuestion.get(entry.q);
    const row=document.createElement('li');
    const details=document.createElement('details');
    const summary=document.createElement('summary');
    const title=document.createElement('strong');
    title.textContent=questionText(entry.q,entry.nl||question?.nl);
    const answer=document.createElement('span');
    answer.textContent=(entry.answer || tr('No answer','Geen antwoord'))+'  ·  +'+entry.score+' pt';
    if(entry.accepted && entry.answer.toLowerCase()!==entry.accepted.toLowerCase())answer.textContent+='  ·  '+tr('Accepted as ','Geaccepteerd als ')+entry.accepted;
    summary.append(title,answer);
    const reveal=document.createElement('p');
    reveal.className='krillion-reveal';
    reveal.textContent='One in a Krillion  ·  '+entry.top+'  (+100 pt)';
    details.append(summary,reveal);
    if(question){
      details.addEventListener('toggle',function open(){
        if(!details.open)return;
        details.removeEventListener('toggle',open);
        attachAnswerBrowser(details,question.a,question.answerAliases);
      });
    }
    row.append(details);list.append(row);
  }
}
function attachAnswerBrowser(details,bank,aliases){
  const tools=document.createElement('div');
  tools.className='answer-tools';
  const filter=document.createElement('select');
  filter.setAttribute('aria-label',tr('Rarity','Zeldzaamheid'));
  filter.add(new Option(tr('All answers','Alle antwoorden'),'all'));
  for(const score of [100,85,60,30,10]) filter.add(new Option(tiers[score],String(score)));
  const search=document.createElement('input');
  search.type='search';search.placeholder=tr('Search answers…','Zoek een antwoord…');
  search.setAttribute('aria-label',search.placeholder);
  const items=document.createElement('div');
  items.className='answer-scroll';
  const more=document.createElement('button');
  more.textContent=tr('Show more','Toon meer');
  const answers=Object.entries(bank).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
  const count=document.createElement('small');
  count.setAttribute('aria-live','polite');
  const norm=s=>s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g,'');
  let matches=[],offset=0;
  function page(){
    for(const [name,score] of matches.slice(offset,offset+80)){
      const line=document.createElement('div');
      line.className='answer-item';line.textContent=name;
      const pts=document.createElement('small');pts.textContent='+'+score+' pt';
      line.append(pts);items.append(line);
    }
    offset+=80;more.hidden=offset>=matches.length;
  }
  function update(){
    const term=norm(search.value.trim());
    const canonical=aliases && Object.hasOwn(aliases,term)?norm(aliases[term]):term;
    matches=answers.filter(([name,score])=>(filter.value==='all'||score===Number(filter.value))&&(!term||norm(name).includes(term)||norm(name)===canonical));
    count.textContent=matches.length.toLocaleString(krillLanguage)+' '+tr('answers','antwoorden');
    items.replaceChildren();items.scrollTop=0;offset=0;page();
    if(!matches.length)items.textContent=tr('No matching answers','Geen antwoorden gevonden');
  }
  filter.onchange=search.oninput=update;more.onclick=page;
  tools.append(filter,search);details.append(tools,count,items,more);update();
}
