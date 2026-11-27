import React,{useEffect,useId,useRef,useState} from 'react';
import {ArrowRight} from 'lucide-react';

const api = import.meta.env.VITE_AGRY_SUBMISSIONS_URL || '';
const turnstileKey = import.meta.env.VITE_AGRY_TURNSTILE_SITE_KEY || '';
const enabled = Boolean(api && turnstileKey);
const captchaAction = 'agry_submission';
const formFields = new Set(['name','email','phone','track','category','age','location','stage','landAccess','growingSize','bottleneck','organization','role','partnershipType','cohortScale','meetingFormat','message']);
const contactMail = {contact:'info@agrydev.co.za',registration:'club@agrydev.co.za',partnership:'partners@agrydev.co.za'};
const tracks = ['2027 Agric Youth Culture Development Program (Closes 6 Jan 2027)','Agrydev Farmers Club Membership','Youth Agri-Culture Camp (2027 Intake)','Agric Youth Culture Development Summit Pass'];
const categories = ['Agri-Youth / Aspiring Founder','Urban / Peri-Urban Farmer','Small-Scale / Emerging Commercial Farmer'];
const priorities = ['Practical Agri-Skills & Agronomy Training','Commercial Off-Taker & Market Linkages','Access to Finance & Investment Readiness','AgriTech & Infrastructure Access','Business Compliance & Formalisation'];
const partnershipTypes = ['ESD Cohort Sponsorship','Municipal Food Security','DFI Investment Pipeline','Summit Sponsorship','Youth Camp Cohort Sponsorship'];
const mapQuery = encodeURIComponent('Nelson Mandela Square, Maude Street, Sandton, South Africa');
const mapLink = 'https://www.google.com/maps/search/?api=1&query='+mapQuery;
const mapEmbed = 'https://maps.google.com/maps?q='+mapQuery+'&z=16&output=embed';

let captchaLoader;
function Turnstile({kind, onToken, onError, attempt}) {
  const host = useRef(null);
  useEffect(()=>{
    let active=true,id;
    if (!captchaLoader) {
      captchaLoader = new Promise((resolve,reject)=>{
        if(window.turnstile) return resolve(window.turnstile);
        const script=document.createElement('script');
        script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
        script.async=true;script.defer=true;
        script.onload=()=>{if(window.turnstile) resolve(window.turnstile);else reject(new Error('Verification unavailable'));};
        script.onerror=()=>{script.remove();reject(new Error('Verification unavailable'));};
        document.head.append(script);
      }).catch(error=>{captchaLoader=undefined; throw error;});
    }
    captchaLoader.then(widget=>{
      if(!active||!host.current) return;
      id=widget.render(host.current,{sitekey:turnstileKey,action:captchaAction,size:'flexible','response-field':false,
        callback:onToken,'expired-callback':()=>onToken(''),'error-callback':()=>{onToken('');onError();}});
    }).catch(()=>{if(active)onError();});
    return ()=>{active=false;if(id!==undefined&&window.turnstile)window.turnstile.remove(id);};
  },[kind,onToken,onError,attempt]);
  return <div className="agry-turnstile" ref={host}/>;
}

const errorMessage = (status) => status===429 ? 'Too many attempts. Wait a moment and try again.' :
  (status===403 || status===422) ? 'Verification failed. Please complete verification and try again.' :
  status===409 ? 'This request overlaps an earlier submission. Contact AGRYDEV if you are unsure whether it was received.' :
  (status===400 || status===413) ? 'Check the highlighted fields and the format of your details, then try again.' :
  'We couldn’t confirm receipt. Your details are still here. Try again or contact AGRYDEV by email.';

const titles = {contact:'Send an enquiry',registration:'Farmers Club & programme registration',partnership:'Corporate & ESD partnership enquiry'};

function Field({name,label,type='text',options,required=false,initial='',autoComplete,maxLength=160,min,max,wide=false}) {
 const id=useId();
 return <div className={wide?'agry-field agry-field-wide':'agry-field'}>
  <label htmlFor={id}>{label}{required&&<span aria-hidden="true"> *</span>}</label>
  {options ? <select id={id} name={name} required={required} defaultValue={initial}>
    <option value="">Select an option</option>{options.map(x=><option key={x}>{x}</option>)}
  </select> : type==='textarea' ? <textarea id={id} name={name} required={required} maxLength={maxLength} rows={4}/> :
  <input id={id} name={name} type={type} required={required} autoComplete={autoComplete} min={min} max={max} maxLength={type==='number'?undefined:maxLength}/>}
 </div>;
}

function EmailEnquiryDraft({kind,context,mail,mailTo}){
 const [draft,setDraft]=useState(null);
 const box=useRef(null);
 useEffect(()=>{if(draft)box.current?.focus();},[draft]);
 const prepare=e=>{
  e.preventDefault();
  const form=new FormData(e.currentTarget);
  const fields=[['Name','name'],['Organisation','organisation'],['Programme','track'],['Enquiry','message']];
  const body=fields.map(([label,key])=>[label,(form.get(key)||'').toString().trim()])
    .filter(([,value])=>value).map(([label,value])=>label+': '+value).join('\n\n');
  const url=mailTo+'&body='+encodeURIComponent(body);
  setDraft({body,url:url.length<=1900?url:mailTo,copyNeeded:url.length>1900});
 };
 const pretrack=tracks.includes(context)?context:context.includes('Farmers Club')?tracks[1]:tracks[0];
 return <form className="agry-enquiry-form" onSubmit={prepare} onChange={()=>setDraft(null)}>
  <p className="agry-form-note">Online submissions aren’t active yet. Fill this in to prepare an email to AGRYDEV. This website does not save or send these details.</p>
  <div className="agry-fields">
   <Field name="name" label="Full name" autoComplete="name" maxLength={90} required/>
   {kind==='registration'&&<Field name="track" label="Programme" options={tracks} required initial={pretrack}/>}
   {kind==='partnership'&&<Field name="organisation" label="Organisation" autoComplete="organization" maxLength={100} required/>}
   <Field name="message" label={kind==='registration'?'What would you like us to know? (optional)':'How can we help?'} type="textarea" maxLength={480} required={kind==='contact'} wide/>
  </div>
  <p className="agry-form-note">Don’t include ID numbers, bank details or information about anyone else.</p>
  <div className="agry-form-actions"><button type="submit" className="agry-contact-action">Prepare email draft <ArrowRight aria-hidden="true"/></button><a href={mailTo}>Email {mail} directly</a></div>
  {draft&&<div className="agry-enquiry-fallback" tabIndex={-1} ref={box}>
   <strong>Email draft ready. Nothing has been sent.</strong>
   <p>{draft.copyNeeded?'Copy the text below into your email app, then send it when ready.':'Open it in your email app, review it, then send it when ready.'}</p>
   <a className="agry-contact-action" href={draft.url}>Open email draft <ArrowRight aria-hidden="true"/></a>
   <label className="agry-field">Text to copy<textarea readOnly rows={4} value={draft.body}/></label>
  </div>}
 </form>;
}

export function EnquiryForm({kind, context=''}) {
 const [token,setToken]=useState(''), [attempt,setAttempt]=useState(0), [phase,setPhase]=useState('idle');
 const [error,setError]=useState(''), [receipt,setReceipt]=useState('');
 const request=useRef(null), busy=useRef(false), outcome=useRef(null);
 const unavailable=useRef(()=>setError('Verification is unavailable. Please use the email link below or reload to try again.')).current;
 useEffect(()=>{if(receipt)outcome.current?.focus();},[receipt]);
 const mail=contactMail[kind];
 const mailTo='mailto:'+mail+'?subject='+encodeURIComponent('Enquiry: '+(context||titles[kind]));
 if(!enabled) return <EmailEnquiryDraft key={kind+':'+context} {...{kind,context,mail,mailTo}}/>;
 if(receipt) return <div role="status" tabIndex={-1} ref={outcome} className="agry-enquiry-fallback">
   <strong>Submission received</strong><p>Your reference is {receipt}. Save it for your records. No automatic confirmation email will be sent.</p>
 </div>;
 const submit=async e=>{
  e.preventDefault(); if(busy.current)return;
  if(!token){setError('Please complete verification before submitting.');return;}
  const form=new FormData(e.currentTarget), data={};
  for(const [key,value] of form){
   if(typeof value==='string'&&value.trim()&&formFields.has(key))data[key]=value.trim();
  }
  if(form.has('priorities'))data.priorities=form.getAll('priorities');
  if(data.age)data.age=Number(data.age);
  data.privacyAcknowledged=form.has('privacyAcknowledged');
  if(kind==='registration')data.ageConfirmed=form.has('ageConfirmed');
  const signature=JSON.stringify(data);
  if(request.current?.data!==signature)request.current={data:signature,key:crypto.randomUUID()};
  busy.current=true;setPhase('sending');setError('');
  try{
   const response=await fetch(api,{method:'POST',credentials:'omit',headers:{'Content-Type':'application/json'},
     body:JSON.stringify({kind,data,captchaToken:token,idempotencyKey:request.current.key}),signal:AbortSignal.timeout(12000)});
   if(!response.ok)throw new Error(errorMessage(response.status));
   const result=await response.json();
   if(![200,201].includes(response.status)||typeof result.reference!=='string'||!/^AGRY-[0-9A-F]{24}$/.test(result.reference)||result.notification!=='off')throw new Error(errorMessage(500));
   setReceipt(result.reference);
  }catch(err){
   setError(err?.message?.startsWith('We couldn’t')||[400,403,409,413,422,429].some(code=>err?.message===errorMessage(code))?err.message:errorMessage(500));
  }finally{
   busy.current=false;setPhase('idle');setToken('');setAttempt(n=>n+1);
  }
 };
 const pretrack=tracks.includes(context)?context:context.includes('Farmers Club')?tracks[1]:tracks[0];
 return <form className="agry-enquiry-form" onSubmit={submit} aria-busy={phase==='sending'}>
   <p className="agry-form-note">Fields marked * are required.</p>
   <div className="agry-fields">
    {kind==='registration'&&<Field name="track" label="Select Program Track" options={tracks} required initial={pretrack} wide/>}
    {kind==='partnership'&&<Field name="organization" label="Organization / Institution" autoComplete="organization" required wide/>}
    <Field name="name" label={kind==='partnership'?'Contact Person':'Full Name & Surname'} autoComplete="name" maxLength={120} required/>
    <Field name="email" label={kind==='partnership'?'Corporate Email':'Email address'} type="email" autoComplete="email" maxLength={254} required/>
    <Field name="phone" label="Mobile / WhatsApp number" type="tel" autoComplete="tel" maxLength={35} required={kind==='registration'}/>
    {kind==='contact'&&<Field name="message" label="How can we help?" type="textarea" maxLength={2000} required wide/>}
    {kind==='registration'&&<>
      <Field name="age" label="Age (optional)" type="number" min={18} max={120}/>
      <Field name="location" label="City / Province" autoComplete="address-level2"/>
      <Field name="category" label="Farmer / Applicant Category" options={categories} initial={categories.includes(context)?context:''}/>
      <Field name="stage" label="Current Commercial Stage" options={['Ideation / Pre-Launch','Active Grower — Informal','Registered Agribusiness (CIPC)']}/>
      <Field name="landAccess" label="Land / Growing Space Access" options={['Yes — Urban Backyard / Rooftop','Yes — Owned Agricultural Land','Yes — Leased / Tribal / Municipal','No — Seeking Shared Hub Access']}/>
      <Field name="growingSize" label="Current Growing Area" maxLength={80}/>
      <fieldset className="agry-field-wide"><legend>Priority support areas (up to 3)</legend>
        {priorities.map(x=><label className="agry-check" key={x}><input name="priorities" type="checkbox" value={x} onChange={e=>{
          const f=e.currentTarget.form;
          if(new FormData(f).getAll('priorities').length>3){e.currentTarget.checked=false;setError('Select up to three priority support areas.');}else setError('');
        }}/><span>{x}</span></label>)}
      </fieldset>
      <Field name="bottleneck" label="Primary Commercial Bottleneck" type="textarea" maxLength={600} wide/>
    </>}
    {kind==='partnership'&&<>
      <Field name="role" label="Role / Title" autoComplete="organization-title" maxLength={120}/>
      <Field name="partnershipType" label="Partnership Interest" options={partnershipTypes} initial={partnershipTypes.includes(context)?context:''} required/>
      <Field name="cohortScale" label="Target Cohort Scale" options={['10 – 25 Youth / Emerging Growers','25 – 50 Youth / Emerging Growers','50 – 150+ Multi-Province Cohort','Summit Title / Deal Room Sponsorship']}/>
      <Field name="meetingFormat" label="Preferred Meeting Format" options={['West Tower, Nelson Mandela Square (Sandton HQ)','Executive Video Briefing (MS Teams / Zoom)']}/>
      <Field name="message" label="Briefing Notes" type="textarea" maxLength={2000} wide/>
    </>}
   </div>
   {kind==='registration'&&<label className="agry-check"><input type="checkbox" name="ageConfirmed" required/><span>I am at least 18 years old. *</span></label>}
   <p className="agry-form-note">AGRYDEV stores these details to review and respond to your request. Authorised staff can review the submission in a protected workspace. Cloudflare Turnstile checks for spam. No automatic confirmation email is sent. Don’t include ID numbers, bank details, documents, or information about children. Contact {mail} with privacy questions.</p>
   <label className="agry-check"><input type="checkbox" name="privacyAcknowledged" required/><span>I understand how AGRYDEV will use the information in this request. *</span></label>
   <Turnstile kind={kind} onToken={setToken} onError={unavailable} attempt={attempt}/>
   {error&&<p className="agry-form-error" role="alert">{error}</p>}
   <div className="agry-form-actions">
     <button className="agry-contact-action" type="submit" disabled={phase==='sending'}>{phase==='sending'?'Submitting…':kind==='registration'?'Submit registration':'Send enquiry'} <ArrowRight aria-hidden="true"/></button>
     <a href={mailTo}>Email instead</a>
   </div>
 </form>;
}

export function ContactSection(){
 return <section className="agry-site-contact" id="contact" aria-labelledby="agry-site-contact-title">
   <div className="agry-site-contact-wrap">
    <div className="agry-site-contact-copy">
      <p className="crop-label">Get in touch</p><h2 id="agry-site-contact-title">Contact us</h2>
      <address><strong>Sandton Headquarters</strong><br/>West Tower, 2nd Floor, Nelson Mandela Square,<br/>Maude Street, Sandown, Sandton</address>
      <ul><li><a href="tel:+27101438540">+27 10 143 8540</a></li><li><a href="mailto:info@agrydev.co.za">info@agrydev.co.za</a></li></ul>
      <EnquiryForm kind="contact"/>
    </div>
    <div className="agry-map" aria-label="Map and directions">
      <iframe title="Google Maps: Nelson Mandela Square, Sandton" src={mapEmbed} loading="lazy" referrerPolicy="no-referrer" allowFullScreen/>
      <a href={mapLink} target="_blank" rel="noopener noreferrer">Open in Google Maps <ArrowRight aria-hidden="true"/></a>
    </div>
   </div>
 </section>;
}
