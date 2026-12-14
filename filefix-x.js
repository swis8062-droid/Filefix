/* FILEFIX X extension: local-first tools + rule-based workflow copilot. */
(() => {
  const newTools = [
    {id:"file-doctor",name:"File Doctor",category:"Smart",description:"Inspect file signatures, extensions, MIME type and basic integrity.",accept:"*/*"},
    {id:"duplicate-hunter",name:"Duplicate Hunter",category:"Smart",description:"Find byte-identical files with SHA-256 fingerprints.",accept:"*/*",multiple:true},
    {id:"format-advisor",name:"Format Advisor",category:"Smart",description:"Recommend practical formats based on a file's detected type and likely use.",accept:"*/*"},
    {id:"archive-inspector",name:"Archive Inspector",category:"Workspace",description:"List ZIP contents, sizes and compression details without extracting.",accept:".zip"},
    {id:"image-colors",name:"Image Color Extractor",category:"Images",description:"Extract a palette of the most frequent colors from an image.",accept:"image/*"},
    {id:"metadata-cleaner",name:"Image Metadata Cleaner",category:"Images",description:"Re-export an image to remove embedded metadata where browser decoding supports it.",accept:"image/*"},
    {id:"json-visualizer",name:"JSON Visualizer",category:"Data",description:"Validate and format JSON into a readable tree-like document.",accept:".json,.txt"},
    {id:"json-schema",name:"JSON Schema Generator",category:"Data",description:"Generate a basic JSON Schema from a sample JSON document.",accept:".json,.txt"},
    {id:"xml-json",name:"XML ↔ JSON",category:"Data",description:"Convert simple XML documents to JSON or JSON objects to XML.",accept:".xml,.json,.txt"},
    {id:"csv-cleaner",name:"CSV Cleaner",category:"Data",description:"Trim cells, remove duplicate rows and export cleaned CSV.",accept:".csv,.txt"},
    {id:"sql-formatter",name:"SQL Formatter",category:"Data",description:"Format SQL keywords and clauses into a readable layout.",accept:".sql,.txt"},
    {id:"log-analyzer",name:"Log Analyzer",category:"Data",description:"Summarize log levels, common errors and line counts.",accept:".log,.txt"},
    {id:"subtitle-converter",name:"Subtitle Converter",category:"Documents",description:"Convert subtitle files between SRT and WebVTT.",accept:".srt,.vtt,.txt"},
    {id:"sensitive-scanner",name:"Sensitive Data Scanner",category:"Security",description:"Find possible emails, phone numbers and ID-like patterns in text files.",accept:".txt,.csv,.json,.md,.log"}
  ];
  const known = new Set(tools.map(t=>t.id));
  tools.push(...newTools.filter(t=>!known.has(t.id)));

  const baseProcessFile = processFile;
  const readText = f => f.text();
  const stem = n => n.replace(/\.[^.]+$/,"");
  const bytesHex = b => [...new Uint8Array(b.slice(0,16))].map(x=>x.toString(16).padStart(2,"0")).join(" ");
  function detectSignature(b) {
    const u=new Uint8Array(b);
    const starts=(a)=>a.every((v,i)=>u[i]===v);
    if(starts([0x25,0x50,0x44,0x46])) return "PDF";
    if(starts([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a])) return "PNG";
    if(starts([0xff,0xd8,0xff])) return "JPEG";
    if(starts([0x50,0x4b,0x03,0x04])||starts([0x50,0x4b,0x05,0x06])) return "ZIP";
    if(starts([0x47,0x49,0x46,0x38])) return "GIF";
    if(String.fromCharCode(...u.slice(0,4))==="RIFF" && String.fromCharCode(...u.slice(8,12))==="WEBP") return "WEBP";
    return "Unknown / text / unsupported";
  }
  function toCsv(rows) {
    return rows.map(row=>row.map(v=>{const s=String(v??"");return /[",\r\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s}).join(",")).join("\r\n");
  }
  function inferSchema(v) {
    if(v===null)return {type:"null"};
    if(Array.isArray(v))return {type:"array",items:v.length?inferSchema(v[0]):{}};
    if(typeof v==="object"){const properties={};for(const [k,val] of Object.entries(v))properties[k]=inferSchema(val);return {type:"object",properties,required:Object.keys(v)};}
    if(typeof v==="number")return {type:Number.isInteger(v)?"integer":"number"};
    return {type:typeof v};
  }
  function xmlNode(node) {
    const obj={};
    if(node.attributes) for(const a of node.attributes)obj["@"+a.name]=a.value;
    for(const child of node.children||[]){const value=xmlNode(child);if(Object.prototype.hasOwnProperty.call(obj,child.tagName)){if(!Array.isArray(obj[child.tagName]))obj[child.tagName]=[obj[child.tagName]];obj[child.tagName].push(value);}else obj[child.tagName]=value;}
    const text=(node.textContent||"").trim();
    if(!Object.keys(obj).length)return text;
    if(text)obj["#text"]=text;
    return obj;
  }
  function objectToXml(name,value) {
    const safe=String(name).replace(/[^A-Za-z0-9_.:-]/g,"_")||"item";
    if(Array.isArray(value))return value.map(v=>objectToXml(safe,v)).join("");
    if(value&&typeof value==="object")return "<"+safe+">"+Object.entries(value).map(([k,v])=>objectToXml(k,v)).join("")+"</"+safe+">";
    return "<"+safe+">"+String(value??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")+"</"+safe+">";
  }
  function srtToVtt(s){return "WEBVTT\n\n"+s.replace(/^\uFEFF/,"").replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g,"$1.$2");}
  function vttToSrt(s){return s.replace(/^\uFEFF?WEBVTT[^\n]*\n+/,"").replace(/(\d{2}:\d{2}:\d{2})\.(\d{3})/g,"$1,$2").trim()+"\n";}
  async function processFileX(id,fs,o={},accept="") {
    if(!fs.length)throw Error("Choose at least one file.");
    const f=fs[0];
    if(id==="file-doctor"||id==="format-advisor"){
      const b=await f.arrayBuffer(),sig=detectSignature(b),ext=(f.name.split(".").pop()||"").toLowerCase();
      const expected={pdf:"PDF",png:"PNG",jpg:"JPEG",jpeg:"JPEG",zip:"ZIP",gif:"GIF",webp:"WEBP"}[ext]||"Not recognized";
      const report={file:f.name,sizeBytes:f.size,mimeType:f.type||"unknown",extension:ext||"none",detectedSignature:sig,extensionMatchesSignature:expected==="Not recognized"||sig==="Unknown / text / unsupported"||expected===sig,firstBytes:bytesHex(b)};
      if(id==="format-advisor"){
        const advice=sig==="JPEG"||sig==="PNG"||sig==="WEBP"||sig==="GIF"?
          ["WebP for smaller web images","PNG for transparency or sharp graphics","JPEG for photographs and broad compatibility"]:
          sig==="PDF"?["PDF for sharing and printing","Keep an editable source copy when available"]:
          sig==="ZIP"?["ZIP for broad archive compatibility","Keep a separate copy of important originals"]:
          ["Keep the original extension until the actual format is confirmed","Use UTF-8 text formats for portable structured data"];
        return {text:JSON.stringify({...report,recommendations:advice},null,2),name:stem(f.name)+"-format-advice.json"};
      }
      const warnings=[];if(!f.size)warnings.push("The file is empty.");if(!report.extensionMatchesSignature)warnings.push("The extension may not match the detected signature.");if(sig==="Unknown / text / unsupported")warnings.push("This quick check cannot identify this format. It is not a malware scan.");
      return {text:JSON.stringify({...report,warnings,notice:"Basic format inspection only. This does not certify that a file is safe."},null,2),name:stem(f.name)+"-file-report.json"};
    }
    if(id==="duplicate-hunter"){
      if(!crypto.subtle)throw Error("SHA-256 requires HTTPS or localhost.");
      const rows=[];for(const file of fs){const h=await crypto.subtle.digest("SHA-256",await file.arrayBuffer());const hash=[...new Uint8Array(h)].map(x=>x.toString(16).padStart(2,"0")).join("");rows.push({name:file.name,size:file.size,sha256:hash});}
      const groups={};rows.forEach(r=>(groups[r.sha256]??=[]).push(r.name));
      const duplicates=Object.entries(groups).filter(([,names])=>names.length>1).map(([sha256,names])=>({sha256,names}));
      return {text:JSON.stringify({filesChecked:rows.length,duplicateGroups:duplicates.length,duplicates,allFiles:rows},null,2),name:"duplicate-report.json"};
    }
    if(id==="archive-inspector"){
      if(!window.JSZip)throw Error("ZIP library did not load. Check your connection and retry.");
      const zip=await JSZip.loadAsync(await f.arrayBuffer()),items=[];
      zip.forEach((path,entry)=>items.push({path,directory:entry.dir,compressedSize:"Not exposed by browser library",uncompressedSize:"Not calculated"}));
      return {text:JSON.stringify({archive:f.name,entries:items.length,files:items},null,2),name:stem(f.name)+"-archive-index.json"};
    }
    if(id==="image-colors"){
      const c=await imageCanvas(f),ctx=c.getContext("2d",{willReadFrequently:true}),w=Math.min(c.width,180),h=Math.max(1,Math.round(c.height*w/c.width)),small=document.createElement("canvas");small.width=w;small.height=h;small.getContext("2d").drawImage(c,0,0,w,h);
      const data=small.getContext("2d",{willReadFrequently:true}).getImageData(0,0,w,h).data,counts={};
      for(let i=0;i<data.length;i+=16){const r=Math.round(data[i]/32)*32,g=Math.round(data[i+1]/32)*32,b=Math.round(data[i+2]/32)*32,key=[Math.min(255,r),Math.min(255,g),Math.min(255,b)].map(v=>v.toString(16).padStart(2,"0")).join("");counts[key]=(counts[key]||0)+1;}
      const palette=Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,12).map(([hex,count])=>({color:"#"+hex,samples:count}));
      return {text:JSON.stringify({image:f.name,width:c.width,height:c.height,palette},null,2),name:stem(f.name)+"-palette.json"};
    }
    if(id==="metadata-cleaner"){
      const c=await imageCanvas(f),type=f.type==="image/jpeg"?"image/jpeg":f.type==="image/webp"?"image/webp":"image/png",blob=await canvasBlob(c,type,.92);
      return {blob,name:stem(f.name)+"-clean."+({ "image/jpeg":"jpg","image/webp":"webp"}[type]||"png")};
    }
    if(id==="json-visualizer"||id==="json-schema"){
      let parsed;try{parsed=JSON.parse(await readText(f));}catch(e){throw Error("Invalid JSON: "+e.message);}
      if(id==="json-schema")return {text:JSON.stringify({$schema:"https://json-schema.org/draft/2020-12/schema",...inferSchema(parsed)},null,2),name:stem(f.name)+".schema.json"};
      return {text:JSON.stringify(parsed,null,2),name:stem(f.name)+"-visualized.json"};
    }
    if(id==="xml-json"){
      const raw=(await readText(f)).trim();
      if(raw.startsWith("<")){
        const doc=new DOMParser().parseFromString(raw,"application/xml");if(doc.querySelector("parsererror"))throw Error("The XML document could not be parsed.");
        return {text:JSON.stringify({[doc.documentElement.tagName]:xmlNode(doc.documentElement)},null,2),name:stem(f.name)+".json"};
      }
      let obj;try{obj=JSON.parse(raw);}catch(e){throw Error("Input must be valid XML or JSON.");}
      return {text:'<?xml version="1.0" encoding="UTF-8"?>\n'+objectToXml("root",obj),name:stem(f.name)+".xml"};
    }
    if(id==="csv-cleaner"){
      const rows=parseCSV(await readText(f));if(!rows.length)throw Error("The CSV file is empty.");
      const cleaned=[],seen=new Set();for(const row of rows){const cells=row.map(v=>String(v).trim()),key=JSON.stringify(cells);if(!seen.has(key)){seen.add(key);cleaned.push(cells);}}
      return {text:toCsv(cleaned),name:stem(f.name)+"-cleaned.csv"};
    }
    if(id==="sql-formatter"){
      const raw=await readText(f);const keywords=["SELECT","FROM","WHERE","GROUP BY","ORDER BY","HAVING","LIMIT","INSERT INTO","VALUES","UPDATE","SET","DELETE FROM","LEFT JOIN","RIGHT JOIN","INNER JOIN","JOIN","ON","UNION"];
      let out=raw.replace(/\s+/g," ").trim();for(const kw of keywords){const re=new RegExp("\\\\b"+kw.replace(/ /g,"\\\\s+")+"\\\\b","gi");out=out.replace(re,"\n"+kw);}
      out=out.replace(/\s*,\s*/g,", ").replace(/\s*;\s*/g,";\n\n").trim();return {text:out+"\n",name:stem(f.name)+"-formatted.sql"};
    }
    if(id==="log-analyzer"){
      const lines=(await readText(f)).split(/\r?\n/),levels={error:0,warn:0,info:0,debug:0},errors=[];
      for(const line of lines){if(/\b(error|fatal|exception)\b/i.test(line)){levels.error++;if(errors.length<30)errors.push(line.slice(0,500));}if(/\b(warn|warning)\b/i.test(line))levels.warn++;if(/\binfo\b/i.test(line))levels.info++;if(/\bdebug\b/i.test(line))levels.debug++;}
      return {text:JSON.stringify({file:f.name,totalLines:lines.length,nonEmptyLines:lines.filter(x=>x.trim()).length,levels,exampleErrors:errors},null,2),name:stem(f.name)+"-log-report.json"};
    }
    if(id==="subtitle-converter"){
      const raw=await readText(f),isVtt=/\.vtt$/i.test(f.name)||/^WEBVTT/m.test(raw),out=isVtt?vttToSrt(raw):srtToVtt(raw);
      return {text:out,name:stem(f.name)+(isVtt?".srt":".vtt")};
    }
    if(id==="sensitive-scanner"){
      const raw=await readText(f),patterns=[["Possible email",/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi],["Possible phone",/\+?\d[\d ()-]{7,}\d/g],["Possible long numeric identifier",/\b\d{8,16}\b/g]],findings=[];
      for(const [label,re] of patterns){let m;while((m=re.exec(raw))&&findings.length<200)findings.push({type:label,match:m[0].slice(0,80),index:m.index});}
      return {text:JSON.stringify({file:f.name,findings:findings.length,items:findings,notice:"Pattern matches can be false positives. Review locally; file content is not uploaded by this tool."},null,2),name:stem(f.name)+"-sensitive-scan.json"};
    }
    return baseProcessFile(id,fs,o,accept);
  }
  processFile = processFileX;

  const oldSelectTool=selectTool;
  selectTool=function(id){oldSelectTool(id);const t=tools.find(x=>x.id===id);if(t){$("fileInput").accept=t.accept||"*/*";$("fileInput").multiple=!!t.multiple;}};
  const oldRenderTools=renderTools;
  renderTools=function(){
    const q=$("search").value.toLowerCase(),cats=[...new Set(tools.map(t=>t.category))];
    $("toolNav").innerHTML=cats.map(cat=>'<div class="category-block"><h4>'+cat+'</h4>'+tools.filter(t=>t.category===cat&&(t.name+" "+t.description).toLowerCase().includes(q)).map(t=>'<button class="tool-nav '+(active===t.id?'selected':'')+'" onclick="selectTool(\''+t.id+'\')">'+t.name+'<span>›</span></button>').join("")+'</div>').join("");
  };
  $("homeGrid").innerHTML=tools.map((t,i)=>'<button class="tool-card" onclick="go(\'tools\');selectTool(\''+t.id+'\')"><div class="tool-card-top"><span class="tool-icon">'+(t.category==="PDF"?"▤":t.category==="Images"?"▧":t.category==="Security"?"⌑":"{ }")+'</span><span class="tool-index">'+String(i+1).padStart(2,"0")+'</span></div><h3>'+t.name+'</h3><p>'+t.description+'</p><span class="tool-open">Open tool →</span></button>').join("");
  renderTools();

  // Rule-based copilot: plans workflows from common plain-language requests; it does not call an AI service.
  const panel=document.createElement("section");
  panel.className="workflow-panel";
  panel.style.marginTop="18px";
  panel.innerHTML='<div class="eyebrow">FILEFIX COPILOT</div><h3 style="font:600 20px Space Grotesk;margin:8px 0">Describe what you want to do</h3><p class="muted">The local planner turns common requests into a workflow. No prompt or file is sent to a server.</p><textarea id="copilotPrompt" rows="3" style="width:100%;resize:vertical;background:var(--bg);color:var(--text);border:1px solid var(--line);border-radius:10px;padding:12px" placeholder="Example: compress this image and convert it to WebP"></textarea><div class="flow-actions"><button class="button primary" id="copilotPlan">Build my workflow →</button></div><div id="copilotResult" class="alert hidden" aria-live="polite"></div>';
  const workflowPanel=document.querySelector("#workflow .workflow-panel");
  if(workflowPanel)workflowPanel.insertAdjacentElement("afterend",panel);
  function planPrompt(prompt){
    const p=prompt.toLowerCase(),steps=[];
    if(/image|photo|picture|صورة|صور/.test(p)){
      if(/resize|dimension|حجم|قياس/.test(p))steps.push("image-resizer");
      if(/compress|smaller|reduce|ضغط|صغّر|تصغير/.test(p))steps.push("image-compressor");
      if(/webp/.test(p))steps.push("image-converter");
      if(/gray|grayscale|أبيض وأسود/.test(p))steps.push("grayscale");
      if(!steps.length)steps.push("image-compressor");
    } else if(/pdf/.test(p)||/بي دي اف/.test(p)){
      if(/merge|combine|دمج/.test(p))steps.push("merge-pdf");
      if(/rotate|تدوير/.test(p))steps.push("rotate-pdf");
      if(/number|ترقيم/.test(p))steps.push("page-numbers");
      if(/extract|split|صفحات/.test(p))steps.push("extract-pdf");
      if(!steps.length)steps.push("pdf-to-text");
    } else if(/csv|spreadsheet|جدول/.test(p))steps.push("csv-cleaner");
    else if(/json/.test(p))steps.push("json-visualizer");
    else if(/subtitle|ترجمة|ترجمة الفيديو/.test(p))steps.push("subtitle-converter");
    else if(/zip|archive|ضغط ملفات/.test(p))steps.push("zip-studio");
    else if(/duplicate|repeated|مكرر/.test(p))steps.push("duplicate-hunter");
    else if(/metadata|privacy|معلومات مخفية/.test(p))steps.push("metadata-cleaner");
    return [...new Set(steps)];
  }
  document.getElementById("copilotPlan").addEventListener("click",()=>{
    const prompt=document.getElementById("copilotPrompt").value.trim(),out=document.getElementById("copilotResult");
    const steps=planPrompt(prompt);
    if(!prompt){out.textContent="Describe the task first.";out.classList.remove("hidden");return;}
    if(!steps.length){out.textContent="I couldn't map that request yet. Try a request about images, PDF, CSV, JSON, subtitles, ZIP archives or duplicates.";out.classList.remove("hidden");return;}
    workflow.splice(0,workflow.length,...steps);renderFlow();
    out.textContent="Workflow created: "+steps.map(id=>tools.find(t=>t.id===id)?.name||id).join(" → ")+". Select the matching input file, review the steps, then run it.";
    out.classList.remove("hidden");
  });
  // Refresh tool navigation after the extension is installed.
  if(typeof updateRun==="function")updateRun();
})();