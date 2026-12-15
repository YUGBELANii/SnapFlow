const DEFAULTS={"admin":"https://admin.fattakse.in/admin/master-product/list","google":"https://www.google.com/search?tbm=isch","gemini":"https://gemini.google.com/app"};
const form=document.getElementById("settings");
const status=document.getElementById("status");
function show(values){for(const key of Object.keys(DEFAULTS))form.elements[key].value=values[key]||DEFAULTS[key];}
chrome.storage.sync.get("snapflowTabTargets",data=>show({...DEFAULTS,...(data.snapflowTabTargets||{})}));
form.addEventListener("submit",event=>{
 event.preventDefault();const values={};
 for(const key of Object.keys(DEFAULTS)){
  const raw=form.elements[key].value.trim();
  try{const url=new URL(raw);if(url.protocol!=="https:")throw new Error();values[key]=url.href;}
  catch{status.textContent="Please enter a valid HTTPS URL for all three tabs.";status.style.color="#ff9a9a";form.elements[key].focus();return;}
 }
 chrome.storage.sync.set({snapflowTabTargets:values},()=>{if(chrome.runtime.lastError){status.textContent=chrome.runtime.lastError.message;status.style.color="#ff9a9a";}else{status.textContent="Saved. Your shortcuts will use these tabs.";status.style.color="#8fe2bd";}});
});
document.getElementById("reset").addEventListener("click",()=>{show(DEFAULTS);chrome.storage.sync.set({snapflowTabTargets:DEFAULTS},()=>{status.textContent="Default tabs restored.";status.style.color="#8fe2bd";});});
