'use strict';
const express=require('express'),path=require('node:path');const app=express();
require('./fred-ai-werk.cjs')(app);
app.get('/api/fred-ai/status',(req,res)=>res.json({enabled:false}));
const allowed=['index.html','style.css','studio.js','github.js','project.js','taken.html','taken.js','taken.css'];
app.get('/',(req,res)=>res.sendFile(path.join(__dirname,'index.html')));
for(const name of allowed)app.get('/'+name,(req,res)=>res.sendFile(path.join(__dirname,name)));
app.listen(process.env.PORT||3000,'0.0.0.0');
