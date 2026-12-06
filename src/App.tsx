import {LegalDocument} from './LegalDocument.mjs';
import {legalPages} from './legal-content.mjs';
import {applySeo,cmsPaths,fetchSettings,nativePaths,readerPath,seo} from './seo.mjs';
import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import PublicCms from './PublicCms.jsx';
import AnalyticsPreferences from './AnalyticsPreferences.jsx';
import PageAssembly from './PageAssembly.jsx';
import {sectionOrder,normalizeAssembly} from './page-assembly.mjs';
import {announceEdition,cmsRequest,cmsRoute,sectionLookup,publishedAssembly} from './agry-public-cms.mjs';
import {ownerOrigins} from './admin/current-page.mjs';
import './public-cms.css';
import {ContactSection, EnquiryForm} from './EnquiryForms.jsx';
import marketGarden from './assets/fieldframe-market-garden.webp';
import marketGardenSmall from './assets/fieldframe-market-garden-small.webp';
import youthGrowing from './assets/fieldframe-youth-growing.webp';
import farmTraining from './assets/fieldframe-bootcamp-training.webp';
import summitProduce from './assets/fieldframe-summit-produce.webp';
import growerPartnership from './assets/fieldframe-grower-partnership.webp';
import landscapePhoto from './assets/clarens-farms-1200.webp';
import harvestPhoto from './assets/organic-produce-1200.webp';
import greenhousePhoto from './assets/sa-greenhouse.webp';
import photoCredits from './credits.json';
const marketCrates = landscapePhoto;
import {
  ArrowRight as LucideArrowRight,
  CheckCircle2,
  Check,
  Sprout,
  Tractor,
  Building2,
  Users,
  BookOpen,
  Briefcase,
  Factory,
  Cpu,
  MapPin,
  Phone,
  Mail,
  Globe,
  Menu,
  X,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Landmark,
  Layers,
  Award,
  ChevronRight,
  Calendar,
  FileCheck2,
  Tent,
  Mic2,
  Sun,
  Zap,
  Clock,
  Ticket,
  Compass,
  Play,
  Star
} from 'lucide-react';

/**
 * Custom Agrydev Brand Lockup SVG
 * Synthesizes receding crop rows/furrows (Sandton Forest / Mineral Crisp)
 * intersecting with rising architectural lines (AgriTech Volt & Kalahari Ochre)
 * into a geometric 'A' monogram.
 */
const AgrydevLogo = ({ variant = 'light', showTagline = true, iconOnly = false, className = '' }) => {
  const isDarkBg = variant === 'dark';
  const primaryStroke = isDarkBg ? '#F7F9F8' : '#0F3D2E';
  const voltAccent = '#7CE35B';
  const ochreAccent = '#C86D44';
  const wordmarkColor = isDarkBg ? '#FFFFFF' : '#0F3D2E';
  const taglineColor = isDarkBg ? '#D1DFD9' : '#3A4640';

  return (
    <div className={`inline-flex items-center gap-3.5 select-none ${className}`}>
      <svg
        width={iconOnly ? '44' : '46'}
        height={iconOnly ? '44' : '46'}
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
        aria-label="Agrydev Monogram"
      >
        {/* Left Rising Architectural Beam */}
        <path d="M14 88L46 14H58L26 88H14Z" fill={primaryStroke} />
        {/* Inner Architectural Pillar */}
        <path d="M32 88L53 39H63L42 88H32Z" fill={primaryStroke} fillOpacity="0.9" />
        {/* Right Ascending Volt Structure */}
        <path d="M52 14H64L92 88H80L52 14Z" fill={voltAccent} />
        {/* Secondary Volt Cross-Vector */}
        <path d="M45 33H55L74 88H64L45 33Z" fill={voltAccent} fillOpacity="0.88" />
        {/* Receding Crop Furrow Cutout */}
        <path
          d="M21 74C36 62 52 56 68 54L65 61C51 63 37 69 24 80L21 74Z"
          fill={isDarkBg ? '#0F3D2E' : '#F7F9F8'}
        />
        {/* Receding Crop Furrow Highlight (Kalahari Ochre / Volt Synthesis) */}
        <path
          d="M25 66C38 56 51 51 64 49L62 54C50 56 38 61 27 71L25 66Z"
          fill={ochreAccent}
        />
      </svg>

      {!iconOnly && (
        <div className="flex flex-col text-left">
          <span
            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", color: wordmarkColor }}
            className="text-2xl font-extrabold tracking-tight leading-none"
          >
            AGRYDEV
          </span>
          {showTagline && (
            <span
              style={{ fontFamily: "'Inter', sans-serif", color: taglineColor }}
              className="text-[11px] font-medium tracking-wide mt-1 leading-none"
            >
              Cultivating the Future of Agribusiness.
            </span>
          )}
        </div>
      )}
    </div>
  );
};

// Decorative, original linework referencing crop rows; it encodes no statistics.
function FieldframeEdge() {
  return <svg className="fieldframe-edge" viewBox="0 0 1440 70" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <path fill="#f6f6ed" d="M0 25h100l42 44h1158l42-44h98v45H0Z"/>
    <path d="M0 25h100l42 44h1158l42-44h98" fill="none" stroke="#f6f6ed" strokeWidth="2"/>
  </svg>;
}

function Furrows() {
  return <svg className="field-furrows" viewBox="0 0 460 140" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
    {Array.from({length:12},(_,n) => <path key={n} d={`M ${-90+n*39},154 Q ${82+n*10},57 ${291+n*9},-6`} fill="none" stroke="currentColor" strokeWidth="1.25"/>)}
    <path d="M0 139H460M0 1H460M44 0V140M420 0V140" fill="none" stroke="currentColor" strokeOpacity=".45" strokeWidth="1"/>
  </svg>;
}

function HeroAgritechIllustration({ onOpenCamp, onOpenClub }) {
  return <article className="editorial-brief" aria-labelledby="brief-title">
    <div className="brief-mast">
      <div><span>2027 Intake Now Open</span><h3 id="brief-title">Next-Gen Agri Ecosystem</h3></div>
      <time dateTime="2027-01-06">Closes 6 Jan 2027</time>
    </div>
    <div className="brief-number">
      {editorialStudy==='C3' && <Furrows/>}
      <span>SMART YIELD TELEMETRY</span><strong>+3.4x Commercial Margin</strong>
    </div>
    <div className="brief-routes">
      <a href={editionHref('camps')} onClick={e=>{if(!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.shiftKey){e.preventDefault();onOpenCamp();}}}>
        <strong>Youth Agri Camps</strong><span>Hands-on 2027 bootcamps</span><ArrowRight/>
      </a>
      <button type="button" onClick={onOpenClub}>
        <strong>Farmers Club</strong><span>Direct off-taker network</span><ArrowRight/>
      </button>
    </div>
    <div className="brief-colophon"><span>5-Pillar Commercial Pathway</span><span>7-Day Member Onboarding →</span></div>
  </article>;
}

function CropLinesAudience({activeSegment, setActiveSegmentId, openApplicationModal}) {
  return <section className="mc-audiences crop-audiences" id="grower-pathways" aria-labelledby="crop-audiences-title">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="crop-audience-lead">
        <div>
          <p className="crop-label">Who We Serve</p>
          <h2 id="crop-audiences-title">Built for Emerging Agricultural Leaders</h2>
          <p>Select your grower profile below to inspect tailored training pathways, value-addition deliverables, and direct market linkages.</p>
        </div>
        <figure>
          <img src={harvestPhoto} alt="Fresh produce arranged at Oranjezicht City Farm" loading="lazy" decoding="async"/>
        </figure>
      </div>
      <div className="crop-path-index" role="group" aria-label="Grower profiles">
        {TARGET_MARKETS.map(({id,badge,title,subtitle}) => {
          const chosen = id === activeSegment.id;
          return <button type="button" key={id} aria-pressed={chosen} aria-controls="crop-pathway"
             onClick={() => setActiveSegmentId(id)}>
            <span className="crop-path-title">
              <span className="crop-label">{badge}</span>
              <strong>{title}</strong>
            </span>
            <span className="crop-path-subtitle">{subtitle}</span>
            <span className="crop-path-action">{chosen ? 'Active Pathway Selected' : 'View Pathway'}<ArrowRight/></span>
          </button>;
        })}
      </div>
      <article className="crop-path-detail" id="crop-pathway" aria-labelledby="crop-pathway-title">
        <div className="crop-path-intro">
          <p className="crop-label">Tailored Commercial Pathway</p>
          <h3 id="crop-pathway-title" aria-live="polite">{activeSegment.title}</h3>
          <p>{activeSegment.description}</p>
          <button type="button" className="crop-path-cta" onClick={() => openApplicationModal({category:activeSegment.formValue})}>
            Apply as {activeSegment.title.split('&')[0].trim()} <ArrowRight/>
          </button>
        </div>
        <div className="crop-path-pairs">
          <div className="crop-pair-head" aria-hidden="true"><span>Bottlenecks We Eliminate</span><span>Agrydev Pathway Deliverables</span></div>
          <ol>
            {activeSegment.challengesSolved.map((item,i) => <li key={item}>
              <p><span className="crop-pair-label">Bottlenecks We Eliminate</span>{item}</p>
              <p><span className="crop-pair-label">Agrydev Pathway Deliverables</span>{activeSegment.deliverables[i]}</p>
            </li>)}
          </ol>
        </div>
      </article>
    </div>
  </section>;
}

function PillarArticle({p,onApply}) {
 return <div className="pillar-reading">
   <div className="pillar-lead">
      <p className="pillar-kicker">Pillar {p.number} • {p.tagline}</p>
      <h3>{p.title}</h3>
      <p className="pillar-overview">{p.overview}</p>
      <div className="pillar-outcome"><span>Target Commercial Outcome</span><strong>{p.outcome}</strong></div>
   </div>
   <div className="pillar-curriculum">
     <h4>Key Deliverables &amp; Curriculum Modules</h4>
     <ol>{p.modules.map((m,i)=><li key={m}><span aria-hidden="true">{i+1}</span><span>{m}</span></li>)}</ol>
     <div className="pillar-apply"><span>Included in Farmers Club &amp; 2027 Cohort</span><button type="button" onClick={onApply}>Apply for Access <ArrowRight/></button></div>
   </div>
 </div>;
}
function PillarExplorer({items,active,onSelect,onApply}) {
 const chosen=items[active];
 const label=(p)=><><span className="pillar-id">{p.number}</span><span className="pillar-heading"><strong>{p.title}</strong><span>{p.tagline}</span></span></>;
 if(editorialStudy==='C2') return <div className="pillar-folds" aria-label="Growth ecosystem pillars">
   {items.map((p,i)=><div key={p.number} className="pillar-fold">
     <h3><button id={'fold-head-'+i} type="button" aria-expanded={i===active} aria-controls={'fold-body-'+i} onClick={()=>onSelect(i)}>
        {label(p)}<span className="fold-sign" aria-hidden="true">{i===active?'−':'+'}</span>
     </button></h3>
     <div id={'fold-body-'+i} role="region" aria-labelledby={'fold-head-'+i} hidden={i!==active}>{i===active&&<PillarArticle p={p} onApply={onApply}/>}</div>
   </div>)}
 </div>;
 return <div className="pillar-spread">
   <div className="pillar-contents" role="group" aria-label="Growth ecosystem pillars">
     {items.map((p,i)=><button key={p.number} type="button" aria-pressed={active===i} aria-controls="pillar-detail" onClick={()=>onSelect(i)}>{label(p)}<ArrowRight className="pillar-arrow"/></button>)}
   </div>
   <div id="pillar-detail" className="pillar-detail" aria-live="polite" aria-atomic="false">
      {editorialStudy==='C3'&&<Furrows/>}
      <PillarArticle p={chosen} onApply={onApply}/>
   </div>
 </div>;
}

// Target Markets Data
const TARGET_MARKETS = [
  {
    id: 'youth',
    formValue: 'Agri-Youth / Aspiring Founder',
    badge: '01 • AGRI-YOUTH (UNDER 35)',
    title: 'Agri-Youth & Next-Gen Founders',
    subtitle: 'Graduates, school-leavers & under-35 innovators launching modern agribusinesses.',
    icon: Sprout,
    accentColor: '#7CE35B',
    description:
      'We rebrand agriculture from manual subsistence into a vibrant, lucrative commercial career. Through our Agri Youth Culture Development mandate, young founders gain practical field training, CIPC registration support, and direct entry into high-growth value chains.',
    challengesSolved: [
      'Lack of hands-on agronomy & hydroponic experience despite ambition',
      'Barriers to CIPC compliance, unit economics, and startup capital readiness',
      'Isolation from established commercial agricultural mentors and buyers'
    ],
    deliverables: [
      'Priority admission to Youth Agri-Culture Camps & 2027 Development Program',
      'End-to-end Agribusiness Startup Incubation & DFI/grant pitch readiness',
      'Full induction into the Agrydev Farmers Club peer & buyer network'
    ]
  },
  {
    id: 'urban',
    formValue: 'Urban / Peri-Urban Farmer',
    badge: '02 • URBAN & PERI-URBAN',
    title: 'Urban & Peri-Urban Growers',
    subtitle: 'Rooftop, backyard, community plot & tunnel cultivators maximizing high-margin yields.',
    icon: Building2,
    accentColor: '#C86D44',
    description:
      'As Gauteng and South Africa’s metros expand, we equip urban innovators with space-efficient, high-yield cultivation methodologies—turning underutilized city plots, rooftops, and peri-urban tunnels into profitable hyper-local food hubs.',
    challengesSolved: [
      'Space and water constraints in dense urban and peri-urban environments',
      'Selecting high-margin specialty crops (herbs, microgreens, leafy greens)',
      'Connecting hyper-local harvests to urban hospitality, grocers, and processors'
    ],
    deliverables: [
      'Precision urban tunnel, hydroponic, and climate-smart growing blueprints',
      'Agritech Access for water-efficient irrigation and digital farm management',
      'Direct B2B market access to Johannesburg & Gauteng commercial buyers'
    ]
  },
  {
    id: 'small-scale',
    formValue: 'Small-Scale / Emerging Commercial Farmer',
    badge: '03 • SMALL-SCALE GROWERS',
    title: 'Small-Scale & Emerging Commercial Farmers',
    subtitle: 'Existing growers scaling from subsistence into formal retail off-take readiness.',
    icon: Tractor,
    accentColor: '#0F3D2E',
    description:
      'For growers who already possess agricultural land and dedication, we remove the technical, processing, and market bottlenecks that trap farms at thin raw-commodity margins—unlocking consistent retail and institutional off-take.',
    challengesSolved: [
      'High post-harvest crop spoilage and volatile informal market pricing',
      'Limited access to modern climate-smart irrigation and yield tracking',
      'Inability to meet formal retail quality, volume, and packaging standards'
    ],
    deliverables: [
      'Agro-Processing Hub pathways to create shelf-stable, high-margin goods',
      'Collective input-purchasing power through the Agrydev Farmers Club',
      'Direct commercial off-taker linkages and crop-planning alignment'
    ]
  }
];

// 5-Pillar Ecosystem Data
const ECOSYSTEM_PILLARS = [
  {
    number: '01',
    title: 'The Agrydev Farmers Club',
    tagline: 'Community, Collective Buying & Commercial Off-Taker Access',
    icon: Users,
    badgeBg: '#7CE35B',
    badgeText: '#0F3D2E',
    overview:
      'An exclusive, high-accountability membership network uniting youth, urban, and small-scale farmers. We replace farming in isolation with collective bargaining power, shared market intelligence, and direct buyer introductions.',
    modules: [
      'Collective input-purchasing discounts on seeds, seedlings, and nutrients',
      'Monthly Sandton & regional commercial off-taker networking roundtables',
      'Peer-to-peer founder accountability cohorts and crop-cycle synchronization'
    ],
    outcome: 'Predictable commercial off-take pipelines & lower input costs'
  },
  {
    number: '02',
    title: 'Agri-Skills Academy',
    tagline: 'Hands-On Climate-Smart Cultivation & Soil Health',
    icon: BookOpen,
    badgeBg: '#7CE35B',
    badgeText: '#0F3D2E',
    overview:
      'Equal-access, field-tested technical training designed to bridge the gap between classroom theory and profitable harvest. Every module prioritizes practical, climate-smart execution.',
    modules: [
      'Soil health diagnostics, regenerative nutrition & climate-smart cultivation',
      'Protected tunnel & urban high-density hydroponic crop management',
      'Post-harvest handling, grading, cold-chain hygiene & food safety compliance'
    ],
    outcome: 'Consistent, retail-grade crop yields across seasons'
  },
  {
    number: '03',
    title: 'Agribusiness Startup Incubator',
    tagline: 'CIPC Compliance, Unit Economics & DFI/Grant Readiness',
    icon: Briefcase,
    badgeBg: '#7CE35B',
    badgeText: '#0F3D2E',
    overview:
      'We transform growers into bankable business founders. Our Sandton-structured incubation track builds the governance, unit economics, and financial discipline required by DFIs, banks, and corporate ESD funds.',
    modules: [
      'CIPC registration, SARS tax compliance & agricultural regulatory readiness',
      'Crop unit-economics modeling, cash-flow forecasting & cost accounting',
      'Grant, blended-finance, and DFI investment deck preparation'
    ],
    outcome: 'Bankable, audit-ready agricultural enterprises'
  },
  {
    number: '04',
    title: 'Agro-Processing Hub',
    tagline: 'Value Addition, Packaging & Shelf-Stable Margin Expansion',
    icon: Factory,
    badgeBg: '#C86D44',
    badgeText: '#FFFFFF',
    overview:
      'True agricultural wealth is captured beyond the farm gate. We equip growers with practical agro-processing pathways to transform perishable harvests into shelf-stable, branded consumer products.',
    modules: [
      'Dehydration, cold-pressing, sauce formulation, and specialty packaging',
      'Shelf-life extension, nutritional labeling & retail barcoding standards',
      'Contract-processing access to eliminate post-harvest crop losses'
    ],
    outcome: 'Up to 3x margin expansion & zero post-harvest spoilage'
  },
  {
    number: '05',
    title: 'Agritech Access',
    tagline: 'Precision Irrigation, Digital Farm Management & Yield Analytics',
    icon: Cpu,
    badgeBg: '#C86D44',
    badgeText: '#FFFFFF',
    overview:
      'Democratizing modern agricultural technology for emerging growers—providing practical exposure to precision irrigation concepts, digital farm-management apps, and data-driven yield tracking.',
    modules: [
      'Sensor-informed precision irrigation & water-conservation systems',
      'Digital farm record-keeping, input-to-yield analytics & harvest forecasting',
      'Pilot testing partnerships with leading South African agritech innovators'
    ],
    outcome: 'Data-driven farm efficiency & climate resilience'
  }
];

// Youth Agri-Culture Camps Data
const CAMP_TRACKS = [
  {
    id: 'hydroponics',
    badge: 'CAMP TRACK 01 • 3-DAY IMMERSIVE',
    title: 'Urban Hydroponics & High-Value Crops Camp',
    duration: '3 Days • Practical Greenhouse & Urban Hub',
    location: 'Gauteng Peri-Urban Training Hub & Sandton Briefing',
    idealFor: 'Youth founders, rooftop growers & small-plot innovators',
    highlights: [
      'Hands-on setup of vertical NFT hydroponic towers & climate-smart tunnels',
      'Nutrient dosing, pH/EC sensor calibration & precision drip irrigation demos',
      'High-margin crop selection: specialty herbs, microgreens, peppers & leafy greens',
      'Direct buyer quality-grading simulation & harvest logistics sprint'
    ],
    included: [
      'Full practical greenhouse training & starter agronomy toolkit',
      'Digital farm-tracking app onboarding & crop yield calculator',
      'Agrydev Youth Agri-Culture Camp Certificate & Farmers Club fast-track'
    ]
  },
  {
    id: 'processing',
    badge: 'CAMP TRACK 02 • 3-DAY VALUE-ADD LAB',
    title: 'Agro-Processing & Food Brand Lab',
    duration: '3 Days • Commercial Kitchen & Packaging Studio',
    location: 'Johannesburg Agro-Processing Partner Facility',
    idealFor: 'Growers ready to turn raw harvests into retail-ready products',
    highlights: [
      'Formulating shelf-stable sauces, dehydrated spices, cold-pressed oils & dried fruit',
      'Food safety compliance (HACCP fundamentals), shelf-life testing & hygiene SOPs',
      'Retail packaging design, barcoding, unit costing & wholesale margin pricing',
      'Live tasting & feedback panel with specialty grocers and hospitality buyers'
    ],
    included: [
      'Hands-on product prototype batch created during the camp',
      'Retail costing & packaging compliance playbook',
      'Direct introduction to Agrydev’s Agro-Processing Hub network'
    ]
  },
  {
    id: 'startup',
    badge: 'CAMP TRACK 03 • 4-DAY VENTURE SPRINT',
    title: 'Agri-Startup & Funding Bootcamp',
    duration: '4 Days • Sandton Executive & Field Hybrid',
    location: 'Nelson Mandela Square, Sandton + Field Site Visit',
    idealFor: 'Under-35 agri-founders preparing for ESD, grant & DFI funding',
    highlights: [
      'Building a bankable agribusiness model: crop unit economics & cash-flow sheets',
      'CIPC, SARS, and land-lease governance checklist for institutional readiness',
      'Agritech drone & satellite crop-monitoring live field demonstration',
      'Final Demo Day pitch in front of Sandton ESD managers and impact investors'
    ],
    included: [
      'Investor-ready 10-slide Agri-Venture Pitch Deck & financial template',
      '1-on-1 mentorship clinic with Agrydev incubation advisors',
      'Automatic induction into the 2027 Agric Youth Culture Development cohort'
    ]
  }
];

// Summit Agenda & Tracks Data
const SUMMIT_TRACKS = [
  {
    time: '08:30 – 10:15',
    track: 'MAIN PLENARY',
    title: 'Sandton Capital Meets Grassroots Soil',
    speaker: 'DFI Executives, Corporate ESD Heads & Agrydev Leadership',
    desc: 'Opening keynote dialogue on unlocking blended finance, corporate procurement off-take, and municipal land access for South Africa’s next generation of young commercial farmers.'
  },
  {
    time: '10:45 – 12:30',
    track: 'LIVE COMPETITION',
    title: 'Youth Agri-Pitch Arena',
    speaker: 'Top 12 Youth & Urban Agri-Founders (Under 35)',
    desc: 'High-energy live pitch showcase where emerging agri-entrepreneurs present scalable hydroponic, agro-processing, and agritech ventures for ESD catalytic grants and off-take contracts.'
  },
  {
    time: '13:30 – 15:15',
    track: 'INTERACTIVE EXPO',
    title: 'Agritech & Smart Farming Expo',
    speaker: 'Precision Irrigation, Drone Telemetry & Input Innovators',
    desc: 'Hands-on demonstration zone featuring solar-powered drip kits, mobile yield analytics, vertical farming modules, and affordable climate-smart inputs for small-scale growers.'
  },
  {
    time: '15:30 – 17:00',
    track: 'B2B MATCHMAKING',
    title: 'Retail Off-Taker Deal Room',
    speaker: 'Commercial Fresh Produce Buyers, Grocers & Processors',
    desc: 'Structured speed-networking deal room connecting vetted Farmers Club growers directly with institutional buyers seeking consistent local supply.'
  }
];

const SUMMIT_PASSES = [
  {
    name: 'Youth Founder Pass',
    tag: 'UNDER 35 • SUBSIDIZED ACCESS',
    price: 'Sponsored / Free Application',
    accent: '#7CE35B',
    perks: [
      'Full access to Main Plenary Keynotes & Agritech Expo',
      'Eligibility to apply for the Youth Agri-Pitch Arena',
      '2027 Agric Youth Culture Development priority onboarding'
    ]
  },
  {
    name: 'Urban & Small-Scale Grower Pass',
    tag: 'ACTIVE GROWERS & CLUB MEMBERS',
    price: 'Included for Farmers Club',
    accent: '#C86D44',
    perks: [
      'Full Summit access + Retail Off-Taker Deal Room entry',
      'Agro-Processing & Supply-Chain Readiness Clinic',
      'Collective input-buyer voucher pack from Expo sponsors'
    ]
  },
  {
    name: 'Corporate / ESD Partner Delegate',
    tag: 'SANDTON EXECUTIVE & INSTITUTIONAL',
    price: 'Corporate / Sponsor Table',
    accent: '#0F3D2E',
    perks: [
      'VIP Executive Lounge & Deal Room buyer/investor seating',
      'Curated deal-flow book of vetted youth-led agribusinesses',
      'Brand showcase & ESD cohort sponsorship consultation'
    ]
  }
];

const pageNames = { home:'Home & Ecosystem', camps:'Youth Agri-Culture Camps', summit:'Agric Youth Culture Development Summit', corporate:'Corporate & ESD', 'photo-credits':'Image Attribution' };
function entryPage(){
  const marker=document.querySelector('meta[name="agry-entry-page"]')?.getAttribute('content');
  if(marker)return marker;
  const path=window.location.pathname;
  return Object.entries({...cmsPaths,terms:nativePaths.terms,privacy:nativePaths.privacy,read:readerPath}).find(([,route])=>path.endsWith('/'+route))?.[0];
}
function localHref(relative){
  const entry=entryPage();
  return new URL(relative,new URL(entry&&entry!=='home'?'../':'./',window.location.href)).href;
}
function editionHref(page){
  const entry=entryPage();
  if(!entry)return '#/'+page;
  return localHref(Object.hasOwn(nativePaths,page)?nativePaths[page]||'./':'./#/'+page);
}
function fromHash() {
  const entry=entryPage();
  if(Object.hasOwn(legalPages,entry))return entry;
  const id = window.location.hash.slice(2);
  return Object.hasOwn(pageNames,id) ? id : (entry||'home');
}
function Photo({src, srcSet, sizes, alt, variant='', eager=false}) {
  return <figure className={'mc-photo ' + variant}><img src={src} srcSet={srcSet} sizes={sizes} alt={alt} loading={eager?'eager':'lazy'} decoding="async" fetchPriority={eager?'high':undefined}/></figure>;
}

const editorialStudy = 'C3';
// Bootstrap Icons arrow-right (MIT). Inline so previews work offline.
const ArrowRight = ({className=''}) => <svg aria-hidden="true" focusable="false" width="16" height="16" className={className} viewBox="0 0 16 16" fill="currentColor"><path fillRule="evenodd" d="M1 8a.5.5 0 0 1 .5-.5h11.793l-3.147-3.146a.5.5 0 0 1 .708-.708l4 4a.5.5 0 0 1 0 .708l-4 4a.5.5 0 0 1-.708-.708L13.293 8.5H1.5A.5.5 0 0 1 1 8"/></svg>;

function RouteLink({page, onNavigate, active, children, className='', ...props}) {
  return <a {...props} href={editionHref(page)} aria-current={active?'page':undefined} className={'studio-route '+className}
    onClick={e=>{if(!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey&&!e.defaultPrevented){e.preventDefault();onNavigate(page);}}}>{children}</a>;
}

export default function App({editor=null}={}) {
  // Active Top-Level Page View ('home' | 'camps' | 'summit' | 'corporate')
  const [routePage, setActivePage] = useState(fromHash);
  const activePage=editor?.page??routePage;
  const policy=Object.hasOwn(legalPages,activePage)?legalPages[activePage]:null;
  const [dynamicRoute]=useState(()=>!editor&&!policy&&import.meta.env.VITE_AGRY_PUBLIC_CMS_ENABLE==='1'?cmsRoute(window.location.search,entryPage()):null);
  const [published,setPublished]=useState({});
  const [cmsMeta,setCmsMeta]=useState({});
  const seoScope=dynamicRoute?(dynamicRoute.slug?dynamicRoute.kind+':'+dynamicRoute.slug:dynamicRoute.kind==='post'?'blog':'pages'):activePage==='photo-credits'?'credits':activePage;
  const [seoSnapshot,setSeoSnapshot]=useState(null);
  useEffect(()=>{
    if(editor||policy)return;
    const ctrl=new AbortController();
    fetchSettings(seoScope,import.meta.env.VITE_AGRY_PUBLIC_CMS_PUBLISHABLE_KEY,AbortSignal.any([ctrl.signal,AbortSignal.timeout(4500)]))
      .then(data=>{if(!ctrl.signal.aborted)setSeoSnapshot({scope:seoScope,data});}).catch(()=>{});
    return ()=>ctrl.abort();
  },[seoScope,Boolean(editor)]);
  useEffect(()=>{
    if(editor)return;
    const baseReady=seoSnapshot?.scope===seoScope;
    // Keep crawler-ready build-time tags intact when runtime settings are unavailable on a direct native route.
    if(!policy&&!baseReady&&entryPage()===seoScope&&!location.search&&!location.hash)return;
    applySeo(seo(seoScope,baseReady?seoSnapshot.data:null,dynamicRoute?cmsMeta:{}));
  },[seoScope,seoSnapshot,cmsMeta,dynamicRoute,Boolean(editor)]);
  const [assembly,setAssembly]=useState(null);
  const override=(section,key,fallback)=>editor?.copy?.[section]?.[key]??published[activePage+':'+section]?.[key]??fallback;
  useEffect(()=>{
    if(editor||dynamicRoute||!Object.hasOwn(sectionOrder,activePage)||import.meta.env.VITE_AGRY_PUBLIC_ASSEMBLY_ENABLE!=='1')return;
    const ctrl=new AbortController();
    publishedAssembly(activePage,{signal:AbortSignal.any([ctrl.signal,AbortSignal.timeout(4500)])})
      .then(rows=>{if(!ctrl.signal.aborted)setAssembly({page:activePage,rows:normalizeAssembly(activePage,rows)});}).catch(()=>{});
    return ()=>ctrl.abort();
  },[Boolean(editor),activePage,dynamicRoute]);
  const assemblyRows=editor?.rows??(assembly?.page===activePage?assembly.rows:null);
  useEffect(()=>{
    if(editor||policy||import.meta.env.VITE_AGRY_PUBLIC_CMS_ENABLE!=='1'||dynamicRoute)return;
    const ctrl=new AbortController();
    cmsRequest('sections',null,{signal:AbortSignal.any([ctrl.signal,AbortSignal.timeout(4500)])})
      .then(rows=>{if(!ctrl.signal.aborted)setPublished(sectionLookup(rows));}).catch(()=>{});
    return ()=>ctrl.abort();
  },[dynamicRoute,policy]);
  useEffect(()=>{
    if(editor)return;
    const locationIdentity=dynamicRoute?.slug?dynamicRoute:dynamicRoute?null:{kind:'section',page:activePage};
    announceEdition(locationIdentity);
    const identify=e=>{
      if(e.source===window.parent&&ownerOrigins.includes(e.origin)&&e.data?.type==='agrydev.site-location.request.v1')
        announceEdition(locationIdentity,e.origin);
    };
    window.addEventListener('message',identify);
    return ()=>window.removeEventListener('message',identify);
  },[activePage,dynamicRoute,Boolean(editor)]);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const noticeRef = useRef(null);
  const navBarRef = useRef(null);
  useLayoutEffect(() => {
    const notice = noticeRef.current;
    const nav = navBarRef.current;
    if (!notice || !nav) return;
    const sync = () => {
      const navRow = nav.firstElementChild;
      const n = Math.ceil(notice.getBoundingClientRect().height);
      const h = Math.ceil(navRow?.getBoundingClientRect().height ?? nav.getBoundingClientRect().height);
      notice.parentElement.style.setProperty('--agry-notice-height', n + 'px');
      notice.parentElement.style.setProperty('--agry-header-height', (n + h) + 'px');
    };
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(notice);
    if (nav.firstElementChild) observer.observe(nav.firstElementChild);
    return () => observer.disconnect();
  }, []);

  // Interactive Section States
  const [activeSegmentId, setActiveSegmentId] = useState('youth');
  const [activePillarIdx, setActivePillarIdx] = useState(0);
  const [activeCampId, setActiveCampId] = useState('hydroponics');

  const [clubModalOpen, setClubModalOpen] = useState(false);
  const [partnerModalOpen, setPartnerModalOpen] = useState(false);
  const [inquiry, setInquiry] = useState('');

  useEffect(() => {
    const sync = () => {
      setActivePage(fromHash());
      setMobileMenuOpen(false);
      window.scrollTo(0,0);
      requestAnimationFrame(() => document.querySelector('main h1')?.focus({preventScroll:true}));
    };
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);
  useEffect(() => {
    const onKey = e => {
      if (e.key !== 'Escape') return;
      if (clubModalOpen) setClubModalOpen(false);
      if (partnerModalOpen) setPartnerModalOpen(false);
      if (mobileMenuOpen) { setMobileMenuOpen(false); document.getElementById('mc-nav-toggle')?.focus(); }
    };
    document.addEventListener('keydown',onKey);
    return () => document.removeEventListener('keydown',onKey);
  }, [mobileMenuOpen, clubModalOpen, partnerModalOpen]);
  useEffect(() => {
    if (!clubModalOpen && !partnerModalOpen) return;
    const dialog = document.querySelector('.mc-dialog');
    const previous = document.activeElement;
    const list = () => [...dialog.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href]')].filter(el=>el.getClientRects().length);
    const focusable = list();
    focusable[0]?.focus();
    const bodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const trap = e => {
      if (e.key !== 'Tab') return;
      const xs=list(),first=xs[0],last=xs.at(-1);
      if (!first) return;
      if (e.shiftKey && (document.activeElement===first || !dialog.contains(document.activeElement))) {e.preventDefault();last.focus();}
      else if (!e.shiftKey && (document.activeElement===last || !dialog.contains(document.activeElement))) {e.preventDefault();first.focus();}
    };
    document.addEventListener('keydown',trap);
    return () => {document.removeEventListener('keydown',trap);document.body.style.overflow=bodyOverflow;previous?.focus({preventScroll:true});};
  }, [clubModalOpen, partnerModalOpen]);
  const navigateToPage = (pageId) => {
    if (editor||!Object.hasOwn(pageNames,pageId)) return;
    if(entryPage()){
      const target=editionHref(pageId);
      if(window.location.href!==target)window.location.assign(target);
      else window.scrollTo(0,0);
      return;
    }
    if(dynamicRoute){
      const url=new URL('./',window.location.href);url.hash='/'+pageId;
      window.location.assign(url);return;
    }
    setActivePage(pageId);
    setMobileMenuOpen(false);
    if (window.location.hash !== '#/'+pageId) window.location.hash = '/'+pageId;
    else window.scrollTo(0,0);
  };

  const openApplicationModal = ({ category, programTrack } = {}) => {
    if(editor)return;
    setInquiry(programTrack || category || 'Farmers Club and Agri Youth Culture Development');
    setPartnerModalOpen(false);
    setClubModalOpen(true);
    setMobileMenuOpen(false);
  };

  const openPartnershipModal = (type = null) => {
    if(editor)return;
    setInquiry(type || 'Corporate & ESD partnership');
    setClubModalOpen(false);
    setPartnerModalOpen(true);
    setMobileMenuOpen(false);
  };

  const activeSegment = TARGET_MARKETS.find((m) => m.id === activeSegmentId) || TARGET_MARKETS[0];

  const activeCamp = CAMP_TRACKS.find((c) => c.id === activeCampId) || CAMP_TRACKS[0];

  const NAV_TABS = [
    { id: 'home', label: 'Home & Ecosystem' },
    { id: 'camps', label: 'Youth Agri-Culture Camps', badge: '2027' },
    { id: 'summit', label: 'Agric Youth Culture Development Summit' },
    { id: 'corporate', label: 'Corporate & ESD' }
  ];

  return (
    <div
      style={{ fontFamily: "'Inter', sans-serif", backgroundColor: '#F7F9F8', color: '#1E242B' }}
      className="mc-root concept-2 studio-c study-c3 crop-r2 crop-edition ce-fieldframe min-h-screen flex flex-col antialiased selection:bg-[#7CE35B] selection:text-[#0F3D2E]"
    >
      <a href="#main-content" className="mc-skip" onClick={e=>{e.preventDefault();document.getElementById('main-content')?.focus()}}>Skip to content</a>
      {/* TOP ANNOUNCEMENT RIBBON (2027 COHORT URGENCY) */}
      <div ref={noticeRef} className="agry-top-notice bg-[#0F3D2E] text-white text-xs py-2 px-4 border-b border-white/10">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-block w-2 h-2 rounded-full bg-[#7CE35B] animate-pulse" />
            <span className="font-semibold text-[#E2EFE9]">
              <strong className="text-[#7CE35B]">2027 Intake Open:</strong> Agric Youth Culture
              Development Program &amp; Farmers Club —{' '}
              <span className="underline decoration-[#C86D44] decoration-2 underline-offset-2 font-bold text-white">
                Closing Date: 6 January 2027
              </span>
            </span>
          </div>
          <button
            onClick={() =>
              openApplicationModal({
                programTrack: '2027 Agric Youth Culture Development Program (Closes 6 Jan 2027)'
              })
            }
            className="studio-register text-[#7CE35B] hover:text-white font-extrabold inline-flex items-center gap-1 cursor-pointer"
          >
            Register Now <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* STICKY MAIN NAVIGATION BAR */}
      <header ref={navBarRef} className="agry-site-nav sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#0F3D2E]/10 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
          {/* Left: Agrydev Custom Monogram & Wordmark */}
          <RouteLink
            page={'home'} onNavigate={navigateToPage}
            className="focus:outline-none cursor-pointer shrink-0"
          >
            <AgrydevLogo variant="light" showTagline={true} />
          </RouteLink>

          {/* Center: Interactive Multi-Page View Tabs */}
          <nav aria-label="Main navigation" className="hidden xl:flex items-center gap-1.5 bg-[#F7F9F8] p-1.5 rounded-2xl border border-[#0F3D2E]/10">
            {NAV_TABS.map((tab, index) => {
              const isActive = activePage === tab.id;
              return (
                <React.Fragment key={tab.id}>
                  {index > 0 && <span aria-hidden="true" className="agry-nav-separator"/>}
                  <RouteLink
                  page={tab.id} onNavigate={navigateToPage} active={isActive}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all inline-flex items-center gap-1.5 cursor-pointer ${
                    isActive
                      ? 'bg-[#0F3D2E] text-white shadow-sm'
                      : 'text-[#1E242B] hover:text-[#0F3D2E] hover:bg-white'
                  }`}
                >
                  <span>{tab.label}</span>
                  {tab.badge && (
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold ${
                        isActive
                          ? 'bg-[#7CE35B] text-[#0F3D2E]'
                          : 'bg-[#7CE35B]/35 text-[#0F3D2E]'
                      }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                  </RouteLink>
                </React.Fragment>
              );
            })}
          </nav>

          {/* Right: Vibrant Action Buttons */}
          <div className="hidden md:flex items-center gap-2.5 shrink-0">
            <button
              onClick={() => openApplicationModal()}
              style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
              className="px-4 py-2.5 rounded-xl bg-[#7CE35B] text-[#0F3D2E] font-extrabold text-xs sm:text-sm shadow-sm hover:brightness-95 transition-all inline-flex items-center gap-1.5 cursor-pointer"
            >
              Join Farmers Club
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => openPartnershipModal()}
              style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
              className="px-4 py-2.5 rounded-xl bg-[#0F3D2E] text-white font-bold text-xs sm:text-sm hover:brightness-110 transition-all cursor-pointer"
            >
              Partner With Us
            </button>
          </div>

          {/* Mobile / Tablet Menu Toggle */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="xl:hidden p-2.5 rounded-xl text-[#0F3D2E] bg-[#F7F9F8] border border-[#0F3D2E]/10 hover:bg-[#7CE35B]/20 transition-colors cursor-pointer"
            id="mc-nav-toggle" aria-expanded={mobileMenuOpen} aria-label="Toggle Navigation"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile / Tablet Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="fieldframe-mobile-menu xl:hidden bg-white border-b border-[#0F3D2E]/15 px-4 pt-3 pb-6 space-y-4 shadow-xl">
            <div className="flex flex-col space-y-1.5">
              {NAV_TABS.map((tab) => {
                const isActive = activePage === tab.id;
                return (
                  <RouteLink
                    key={tab.id}
                    page={tab.id} onNavigate={navigateToPage} active={isActive}
                    className={`w-full text-left py-3 px-4 rounded-xl text-sm font-bold flex items-center justify-between transition-all ${
                      isActive
                        ? 'bg-[#0F3D2E] text-white'
                        : 'bg-[#F7F9F8] text-[#1E242B] hover:bg-[#7CE35B]/20'
                    }`}
                  >
                    <span>{tab.label}</span>
                    {tab.badge && (
                      <span className="px-2 py-0.5 rounded bg-[#7CE35B] text-[#0F3D2E] text-[10px] font-extrabold">
                        {tab.badge}
                      </span>
                    )}
                  </RouteLink>
                );
              })}
            </div>
            <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                onClick={() => openApplicationModal()}
                className="w-full py-3 px-4 rounded-xl bg-[#7CE35B] text-[#0F3D2E] font-extrabold text-sm text-center"
              >
                Join Farmers Club →
              </button>
              <button
                onClick={() => openPartnershipModal()}
                className="w-full py-3 px-4 rounded-xl bg-[#0F3D2E] text-white font-bold text-sm text-center"
              >
                Partner With Us
              </button>
            </div>
          </div>
        )}
      </header>

      {/* ===================================================================== */}
      {/* VIEW 1: HOME & ECOSYSTEM (FULL BRIGHT LANDING PAGE EXPERIENCE)        */}
      {/* ===================================================================== */}
      {policy&&<main id="main-content" tabIndex={-1} className="agry-legal-main flex-1"><LegalDocument policy={policy}/></main>}
      {dynamicRoute&&<PublicCms route={dynamicRoute} onMetadata={setCmsMeta} localHref={localHref}/>}
      {!dynamicRoute&&activePage==='read'&&<main id="main-content" tabIndex={-1} className="agry-cms-main flex-1"><h1>Website content</h1><nav aria-label="Content navigation"><a href={localHref(cmsPaths.blog)}>AGRYDEV Journal</a><a href={localHref(cmsPaths.pages)}>More from AGRYDEV</a></nav></main>}
      {!dynamicRoute && activePage === 'home' && (
        <main id="main-content" tabIndex={-1} className="flex-1 mc-home">
          <PageAssembly page={activePage} rows={assemblyRows} editor={editor}>
          <section data-site-section="hero" className="mc-home-hero">
            <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-16 lg:pt-16 lg:pb-20">
              <div className="mc-hero-grid grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
                {/* Left Column */}
                <div className="mc-hero-copy lg:col-span-7 space-y-6">
                  <div className="inline-flex flex-wrap items-center gap-2 px-4 py-2 rounded-full bg-[#0F3D2E] text-white text-xs font-extrabold tracking-wider uppercase shadow-sm">
                    <Sparkles className="w-3.5 h-3.5 text-[#7CE35B]" />
                    <span>{override('hero','eyebrow','AGRI YOUTH CULTURE DEVELOPMENT • 2027 COHORT OPEN')}</span>
                    <span className="px-2 py-0.5 rounded-full bg-[#C86D44] text-white text-[10px]">
                      CLOSING: 6 JAN 2027
                    </span>
                  </div>

                  <h1 tabIndex={-1}
                    style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                    className="text-4xl sm:text-5xl lg:text-[58px] font-extrabold tracking-tight text-[#0F3D2E] leading-[1.06]"
                  >
                    {override('hero','heading',<>Cultivating the Future of{' '}
                    <span className="relative inline-block">
                      <span className="relative z-10">Agribusiness.</span>
                      <span className="absolute bottom-1.5 left-0 right-0 h-3.5 bg-[#7CE35B]/65 -z-0 rounded-sm"/>
                    </span></>)}
                  </h1>

                  <p className="text-lg sm:text-xl text-[#1E242B]/85 leading-relaxed max-w-2xl font-normal">
{override('hero','body','Empowering the next generation of youth, urban, and small-scale farmers to build scalable, tech-enabled, and commercially viable agricultural enterprises.')}
                  </p>

                  {/* Dual High-Energy CTAs */}
                  <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
                    <button
                      onClick={() => openApplicationModal()}
                      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                      className="studio-main-action px-7 py-4 rounded-2xl bg-[#7CE35B] text-[#0F3D2E] font-extrabold text-base shadow-lg shadow-[#7CE35B]/30 hover:brightness-95 transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      Apply for Farmers Club
                      <ArrowRight className="w-5 h-5" />
                    </button>

                    <RouteLink
                      page={override('hero','linkPath','camps')} onNavigate={navigateToPage}
                      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                      className="studio-secondary-action px-7 py-4 rounded-2xl bg-[#0F3D2E] text-white font-bold text-base shadow-md hover:brightness-110 transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {override('hero','linkLabel','Explore 2027 Camps & Summit')}
                      <ArrowRight className="w-4 h-4" />
                    </RouteLink>
                  </div>

                  {/* Quick Highlight Badges */}
                  <div className="pt-2 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs sm:text-sm font-semibold text-[#0F3D2E]">
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-[#0F3D2E] fill-[#7CE35B]" />
                      Equal-Access Practical Training
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-[#0F3D2E] fill-[#7CE35B]" />
                      Agro-Processing &amp; Agritech
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-[#0F3D2E] fill-[#7CE35B]" />
                      Sandton Commercial Network
                    </span>
                  </div>
                </div>

                <Photo variant="mc-hero-photo" src={marketGarden} srcSet={marketGardenSmall+' 768w, '+marketGarden+' 1500w'} sizes="100vw" alt="Illustrative market garden with vegetable rows, fruit trees and a farm packing shed" eager/>
                <FieldframeEdge/>
              </div>
              <div className="mc-intake-spread">
                <figure className="intake-photo">
                  <img src={youthGrowing} alt="Illustrative scene of young agriculture learners checking seedlings together" loading="lazy" decoding="async"/>
                </figure>
                <HeroAgritechIllustration
                    onOpenCamp={() => navigateToPage('camps')}
                    onOpenClub={() => openApplicationModal()}
                />
              </div>
            </div>

            {/* Bright Sandton-to-Soil Trust Strip */}
            <div className="fieldframe-home-divider" aria-hidden="true" />
          </section>

          {/* FEATURED SPOTLIGHT BANNER: 2027 CAMPS & DEVELOPMENT SUMMIT */}
          <section data-site-section="programmes" className="mc-programmes py-14 bg-white border-b border-[#0F3D2E]/10">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest text-[#C86D44]">
                    <Zap className="w-3.5 h-3.5" /> {override('programmes','eyebrow','Flagship Youth Initiatives')}
                  </span>
                  <h2
                    style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                    className="text-2xl sm:text-3xl font-extrabold text-[#0F3D2E] mt-1"
                  >
                    {override('programmes','heading','Experience Agrydev Live in 2027')}
                  </h2>
                </div>
                <p className="text-sm text-[#1E242B]/75 max-w-md">
{override('programmes','body','Step into our hands-on field bootcamps or connect directly with Sandton buyers and investors at our annual flagship summit.')}
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Spotlight Card 1: Youth Agri-Culture Camps */}
                <div className="mc-programme-card rounded-3xl bg-gradient-to-br from-[#F1FBE9] to-[#FFFFFF] border-2 border-[#7CE35B] p-7 sm:p-8 flex flex-col justify-between shadow-sm hover:shadow-xl transition-all">
                  <Photo variant="mc-programme-photo" src={farmTraining} alt="Illustrative scene of young trainees learning to grow vegetables in outdoor demonstration beds"/>
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                      <span className="px-3 py-1 rounded-full bg-[#0F3D2E] text-[#7CE35B] text-xs font-extrabold uppercase tracking-wider">
                        Hands-On Bootcamps
                      </span>
                      <span className="text-xs font-bold text-[#C86D44]">
                        2027 Cohort Closing: 6 Jan 2027
                      </span>
                    </div>
                    <h3
                      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                      className="text-2xl font-extrabold text-[#0F3D2E] mb-2.5"
                    >
                      Youth Agri-Culture Camps
                    </h3>
                    <p className="text-sm sm:text-base text-[#1E242B]/85 leading-relaxed mb-5">
                      Immersive multi-day practical bootcamps combining hydroponic greenhouse
                      training, agritech sensor &amp; drone demos, agro-processing food labs, and
                      startup pitch sprints.
                    </p>
                  </div>

                  <div className="pt-4 border-t border-[#0F3D2E]/10 flex flex-wrap items-center justify-between gap-3">
                    <RouteLink
                      page={'camps'} onNavigate={navigateToPage}
                      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                      className="px-5 py-3 rounded-xl bg-[#0F3D2E] text-white font-bold text-sm hover:brightness-110 transition-all inline-flex items-center gap-2 cursor-pointer"
                    >
                      Explore Camp Tracks
                      <ArrowRight className="w-4 h-4 text-[#7CE35B]" />
                    </RouteLink>
                    <button
                      onClick={() =>
                        openApplicationModal({
                          programTrack: 'Youth Agri-Culture Camp (2027 Intake)'
                        })
                      }
                      className="text-sm font-extrabold text-[#0F3D2E] hover:text-[#C86D44] underline underline-offset-4 cursor-pointer"
                    >
                      Quick Register →
                    </button>
                  </div>
                </div>

                {/* Spotlight Card 2: Agric Youth Culture Development Summit */}
                <div className="mc-programme-card rounded-3xl bg-gradient-to-br from-[#FDF5F0] to-[#FFFFFF] border-2 border-[#C86D44]/50 p-7 sm:p-8 flex flex-col justify-between shadow-sm hover:shadow-xl transition-all">
                  <Photo variant="mc-programme-photo" src={summitProduce} alt="Illustrative youth agriculture summit with a display of fresh green vegetables"/>
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                      <span className="px-3 py-1 rounded-full bg-[#C86D44] text-white text-xs font-extrabold uppercase tracking-wider">
                        Flagship Annual Gathering
                      </span>
                      <span className="text-xs font-bold text-[#0F3D2E]">
                        Sandton • Capital Meets Soil
                      </span>
                    </div>
                    <h3
                      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                      className="text-2xl font-extrabold text-[#0F3D2E] mb-2.5"
                    >
                      Agric Youth Culture Development Summit
                    </h3>
                    <p className="text-sm sm:text-base text-[#1E242B]/85 leading-relaxed mb-5">
                      Where Sandton corporate leaders, DFIs, and retail buyers meet South Africa’s
                      boldest young agri-founders for live pitch competitions, smart-farming expos,
                      and off-taker deal rooms.
                    </p>
                  </div>

                  <div className="pt-4 border-t border-[#0F3D2E]/10 flex flex-wrap items-center justify-between gap-3">
                    <RouteLink
                      page={'summit'} onNavigate={navigateToPage}
                      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                      className="px-5 py-3 rounded-xl bg-[#C86D44] text-white font-bold text-sm hover:brightness-95 transition-all inline-flex items-center gap-2 cursor-pointer"
                    >
                      View Summit Agenda &amp; Passes
                      <ArrowRight className="w-4 h-4" />
                    </RouteLink>
                    <button
                      onClick={() =>
                        openApplicationModal({
                          programTrack: 'Agric Youth Culture Development Summit Pass'
                        })
                      }
                      className="text-sm font-extrabold text-[#0F3D2E] hover:text-[#C86D44] underline underline-offset-4 cursor-pointer"
                    >
                      Reserve Youth Pass →
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 2. INTERACTIVE TARGET MARKET SELECTOR ('WHO WE SERVE') */}
          <CropLinesAudience data-site-section="audience" {...{activeSegment, setActiveSegmentId, openApplicationModal}}/>

          {/* 3. INTERACTIVE 5-PILLAR GROWTH ECOSYSTEM EXPLORER */}
          <section data-site-section="ecosystem" id="growth-ecosystem" className="mc-ecosystem py-20 bg-white border-t border-[#0F3D2E]/10">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
                <div className="max-w-2xl">
                  <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest text-[#C86D44]">
                    <span className="w-8 h-[3px] bg-[#C86D44]" />
                    5-Pillar Growth Ecosystem
                  </div>
                  <h2
                    style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                    className="text-3xl sm:text-4xl font-extrabold text-[#0F3D2E] mt-3 tracking-tight"
                  >
                    Five Integrated Pillars. One Commercial Pathway.
                  </h2>
                </div>
                <p className="text-sm sm:text-base text-[#1E242B]/75 max-w-md">
                  Click any pillar below to inspect its practical training modules, enterprise
                  support tools, and commercial outcomes.
                </p>
              </div>

              <PillarExplorer items={ECOSYSTEM_PILLARS} active={activePillarIdx} onSelect={setActivePillarIdx} onApply={()=>openApplicationModal()}/>
            </div>
          </section>

          {/* 6. CORPORATE & ESD PARTNERSHIP CALLOUT STRIP */}
          <section data-site-section="partnerships" className="mc-partner-band py-16 bg-[#0F3D2E] text-white">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
              <Photo src={growerPartnership} alt="Illustrative scene of growers and a buyer inspecting crates of leafy vegetables together"/>
              <div className="max-w-2xl space-y-3">
                <span className="text-xs font-extrabold uppercase tracking-widest text-[#7CE35B]">
                  Corporate ESD • Municipalities • DFIs • Agritech Sponsors
                </span>
                <h2
                  style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                  className="text-2xl sm:text-3xl font-extrabold text-white"
                >
                  Partner With Agrydev to Scale Youth Agribusiness
                </h2>
                <p className="text-sm sm:text-base text-[#D3E3DC]">
                  Deploy measurable Enterprise &amp; Supplier Development (ESD) cohorts, sponsor
                  Youth Agri-Culture Camps, or source vetted local produce through our Sandton
                  executive desk.
                </p>
              </div>
              <div className="flex flex-wrap gap-3 shrink-0">
                <button
                  onClick={() => openPartnershipModal()}
                  style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                  className="studio-inverse-action px-6 py-4 rounded-xl bg-[#7CE35B] text-[#0F3D2E] font-extrabold text-sm hover:brightness-95 transition-all inline-flex items-center gap-2 cursor-pointer"
                >
                  Schedule Sandton Briefing
                  <ArrowRight className="w-4 h-4" />
                </button>
                <RouteLink
                  page={'corporate'} onNavigate={navigateToPage}
                  className="studio-inverse-link px-6 py-4 rounded-xl border border-white/25 text-white font-bold text-sm hover:bg-white/10 transition-all cursor-pointer"
                >
                  Explore ESD Models
                </RouteLink>
              </div>
            </div>
          </section>
                  </PageAssembly>
        </main>
      )}

      {/* ===================================================================== */}
      {/* VIEW 2: YOUTH AGRI-CULTURE CAMPS (DEDICATED INTERACTIVE PAGE)         */}
      {/* ===================================================================== */}
      {!dynamicRoute && activePage === 'camps' && (
        <main id="main-content" tabIndex={-1} className="flex-1 mc-camps">
          <PageAssembly page={activePage} rows={assemblyRows} editor={editor}>
          {/* Bright Camp Hero */}
          <section data-site-section="hero" className="mc-inner-hero mc-camps-hero bg-gradient-to-br from-[#EAF9E4] via-[#FFFFFF] to-[#FDF4EE] border-b border-[#0F3D2E]/10 py-14 lg:py-20">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
                <div className="lg:col-span-7 space-y-5">
                  <div className="inline-flex flex-wrap items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#0F3D2E] text-[#7CE35B] text-xs font-extrabold uppercase tracking-wider">
                    <Tent className="w-3.5 h-3.5" />
                    <span>{override('hero','eyebrow','2027 Cohort Registrations Open • Closing: 6 January 2027')}</span>
                  </div>
                  <h1 tabIndex={-1}
                    style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                    className="text-4xl sm:text-5xl font-extrabold text-[#0F3D2E] tracking-tight leading-tight"
                  >
                     {override('hero','heading',<>Youth Agri-Culture <span className="text-[#C86D44]">Camps</span></>)}
                  </h1>
                  <p className="text-lg text-[#1E242B]/85 leading-relaxed max-w-2xl">
{override('hero','body','High-energy, hands-on multi-day bootcamps designed for young South Africans (18–35) ready to master modern hydroponic cultivation, agritech sensors & drones, agro-processing food labs, and bankable business modeling.')}
                  </p>
                  <div className="pt-2 flex flex-wrap gap-3.5">
                    <button
                      onClick={() =>
                        openApplicationModal({
                          programTrack: 'Youth Agri-Culture Camp (2027 Intake)'
                        })
                      }
                      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                      className="px-7 py-4 rounded-2xl bg-[#7CE35B] text-[#0F3D2E] font-extrabold text-base shadow-lg shadow-[#7CE35B]/30 hover:brightness-95 transition-all inline-flex items-center gap-2 cursor-pointer"
                    >
                      Register for 2027 Youth Camp
                      <ArrowRight className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => openPartnershipModal('Youth Camp Cohort Sponsorship')}
                      className="px-6 py-4 rounded-2xl bg-white border-2 border-[#0F3D2E] text-[#0F3D2E] font-bold text-sm hover:bg-[#0F3D2E] hover:text-white transition-all cursor-pointer"
                    >
                      Sponsor a Youth Cohort (ESD)
                    </button>
                  </div>
                </div>

                {/* Program 2027 Urgency & Highlight Card */}
                <div className="lg:col-span-5">
                  <Photo src={greenhousePhoto} alt="Plants inside a greenhouse in Cape Town" eager/>
                  <div className="rounded-3xl bg-[#0F3D2E] text-white p-7 shadow-xl border-2 border-[#7CE35B]">
                    <div className="flex items-center justify-between pb-4 border-b border-white/15">
                      <span className="text-xs font-extrabold uppercase tracking-widest text-[#7CE35B]">
                        Flagship 2027 Intake
                      </span>
                      <span className="px-3 py-1 rounded-full bg-[#C86D44] text-white text-xs font-extrabold">
                        Closes 6 Jan 2027
                      </span>
                    </div>
                    <h3
                      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                      className="text-2xl font-extrabold text-white mt-4"
                    >
                      Agric Youth Culture Development Program 2027
                    </h3>
                    <p className="text-sm text-[#D3E3DC] mt-2 leading-relaxed">
                      Every camp graduate gains direct entry into Agrydev’s 2027 development
                      pipeline—uniting practical field mastery with Farmers Club off-taker access.
                    </p>
                    <div className="grid grid-cols-2 gap-3 my-5">
                      <div className="p-3.5 rounded-xl bg-white/10">
                        <div className="text-xl font-extrabold text-[#7CE35B]">100%</div>
                        <div className="text-xs text-[#D3E3DC]">Hands-On Field &amp; Lab</div>
                      </div>
                      <div className="p-3.5 rounded-xl bg-white/10">
                        <div className="text-xl font-extrabold text-[#C86D44]">5 Pillars</div>
                        <div className="text-xs text-[#D3E3DC]">Full Ecosystem Access</div>
                      </div>
                    </div>
                    <button
                      onClick={() =>
                        openApplicationModal({
                          programTrack: '2027 Agric Youth Culture Development Program (Closes 6 Jan 2027)'
                        })
                      }
                      className="w-full py-3.5 rounded-xl bg-[#7CE35B] text-[#0F3D2E] font-extrabold text-sm hover:brightness-95 transition-all cursor-pointer"
                    >
                      Apply Before 6 January 2027 →
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Interactive Camp Track Selector */}
          <section data-site-section="tracks" className="py-16 lg:py-20 bg-[#F7F9F8]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="max-w-2xl mb-10">
                <span className="text-xs font-extrabold uppercase tracking-widest text-[#C86D44]">
                  {override('tracks','eyebrow','Choose Your Bootcamp Focus')}
                </span>
                <h2
                  style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                  className="text-3xl font-extrabold text-[#0F3D2E] mt-2"
                >
                  {override('tracks','heading','Interactive Youth Camp Track Explorer')}
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {CAMP_TRACKS.map((track) => {
                  const isSelected = track.id === activeCampId;
                  return (
                    <button
                      key={track.id}
                      onClick={() => setActiveCampId(track.id)}
                      className={`p-6 rounded-2xl text-left border-2 transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-[#0F3D2E] border-[#0F3D2E] text-white shadow-xl'
                          : 'bg-white border-[#0F3D2E]/10 hover:border-[#0F3D2E]/35 text-[#1E242B]'
                      }`}
                    >
                      <span
                        className={`inline-block text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-md mb-3 ${
                          isSelected
                            ? 'bg-[#7CE35B] text-[#0F3D2E]'
                            : 'bg-[#F7F9F8] text-[#0F3D2E]'
                        }`}
                      >
                        {track.badge}
                      </span>
                      <h3
                        style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                        className={`text-lg font-extrabold leading-snug ${
                          isSelected ? 'text-white' : 'text-[#0F3D2E]'
                        }`}
                      >
                        {track.title}
                      </h3>
                      <p
                        className={`text-xs mt-2 ${
                          isSelected ? 'text-[#C2DBD0]' : 'text-[#1E242B]/70'
                        }`}
                      >
                        {track.duration}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Active Camp Details Card */}
              <div className="mt-6 rounded-3xl bg-white border border-[#0F3D2E]/12 p-6 sm:p-10 shadow-sm">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                  <div className="lg:col-span-5 space-y-4">
                    <span className="text-xs font-extrabold uppercase tracking-widest text-[#C86D44]">
                      {activeCamp.duration}
                    </span>
                    <h3
                      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                      className="text-2xl sm:text-3xl font-extrabold text-[#0F3D2E]"
                    >
                      {activeCamp.title}
                    </h3>
                    <div className="space-y-2 text-sm text-[#1E242B]/80">
                      <p className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-[#0F3D2E] shrink-0" />
                        <span>
                          <strong>Venue:</strong> {activeCamp.location}
                        </span>
                      </p>
                      <p className="flex items-center gap-2">
                        <Users className="w-4 h-4 text-[#C86D44] shrink-0" />
                        <span>
                          <strong>Ideal For:</strong> {activeCamp.idealFor}
                        </span>
                      </p>
                    </div>
                    <div className="pt-3">
                      <button
                        onClick={() =>
                          openApplicationModal({
                            programTrack: `Youth Agri-Culture Camp: ${activeCamp.title}`
                          })
                        }
                        style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                        className="px-6 py-3.5 rounded-xl bg-[#7CE35B] text-[#0F3D2E] font-extrabold text-sm shadow-sm hover:brightness-95 transition-all inline-flex items-center gap-2 cursor-pointer"
                      >
                        Register for This Camp Track
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div className="p-6 rounded-2xl bg-[#F7F9F8] border border-[#0F3D2E]/10">
                      <h4
                        style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                        className="text-xs font-extrabold uppercase tracking-wider text-[#0F3D2E] mb-4"
                      >
                        Bootcamp Curriculum &amp; Labs
                      </h4>
                      <ul className="space-y-3">
                        {activeCamp.highlights.map((item, idx) => (
                          <li key={idx} className="flex items-start gap-2.5 text-sm text-[#1E242B]/85">
                            <span className="w-5 h-5 rounded-md bg-[#0F3D2E] text-[#7CE35B] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                              {idx + 1}
                            </span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="p-6 rounded-2xl bg-[#F3FBF0] border border-[#7CE35B]/50">
                      <h4
                        style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                        className="text-xs font-extrabold uppercase tracking-wider text-[#0F3D2E] mb-4"
                      >
                        What Every Camper Receives
                      </h4>
                      <ul className="space-y-3">
                        {activeCamp.included.map((item, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-2.5 text-sm font-medium text-[#1E242B]"
                          >
                            <Check className="fieldframe-check" aria-hidden="true" strokeWidth={2.35} />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
                  </PageAssembly>
        </main>
      )}

      {/* ===================================================================== */}
      {/* VIEW 3: AGRIC YOUTH CULTURE DEVELOPMENT SUMMIT (DEDICATED PAGE)       */}
      {/* ===================================================================== */}
      {!dynamicRoute && activePage === 'summit' && (
        <main id="main-content" tabIndex={-1} className="flex-1 mc-summit">
          <PageAssembly page={activePage} rows={assemblyRows} editor={editor}>
          {/* Summit Hero */}
          <section data-site-section="hero" className="mc-inner-hero mc-summit-hero bg-gradient-to-br from-[#FFFFFF] via-[#F7F9F8] to-[#FCEEE7] border-b border-[#0F3D2E]/10 py-14 lg:py-20">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <Photo src={marketCrates} alt="Agricultural fields near Clarens in the Free State" eager/>
              <div className="max-w-3xl space-y-5">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#C86D44] text-white text-xs font-extrabold uppercase tracking-wider">
                  <Mic2 className="w-3.5 h-3.5" />
                  <span>{override('hero','eyebrow','Flagship Annual Gathering • Sandton, Johannesburg')}</span>
                </div>
                <h1 tabIndex={-1}
                  style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                  className="text-4xl sm:text-5xl font-extrabold text-[#0F3D2E] tracking-tight leading-tight"
                >
{override('hero','heading',<>Agric Youth Culture Development{' '}<span className="text-[#C86D44]">Summit</span></>)}
                </h1>
                <p className="text-lg text-[#1E242B]/85 leading-relaxed">
{override('hero','body','Bridging Sandton capital and grassroots agricultural innovation. A high-impact full-day summit uniting young agri-founders, corporate ESD directors, DFIs, agritech pioneers, and retail fresh-produce buyers under one roof.')}
                </p>
                <div className="pt-2 flex flex-wrap gap-3.5">
                  <button
                    onClick={() =>
                      openApplicationModal({
                        programTrack: 'Agric Youth Culture Development Summit Pass'
                      })
                    }
                    style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                    className="px-7 py-4 rounded-2xl bg-[#7CE35B] text-[#0F3D2E] font-extrabold text-base shadow-lg shadow-[#7CE35B]/30 hover:brightness-95 transition-all inline-flex items-center gap-2 cursor-pointer"
                  >
                    Reserve Your Summit Pass
                    <Ticket className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => openPartnershipModal('Summit Sponsorship & Deal Room')}
                    className="px-6 py-4 rounded-2xl bg-[#0F3D2E] text-white font-bold text-sm hover:brightness-110 transition-all cursor-pointer"
                  >
                    Become a Summit Sponsor / Buyer
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Summit Agenda & Keynote Tracks */}
          <section data-site-section="agenda" className="py-16 bg-white border-b border-[#0F3D2E]/10">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="mb-10">
                <span className="text-xs font-extrabold uppercase tracking-widest text-[#C86D44]">
                  {override('agenda','eyebrow','Full-Day Program Architecture')}
                </span>
                <h2
                  style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                  className="text-3xl font-extrabold text-[#0F3D2E] mt-2"
                >
                  {override('agenda','heading','Summit Agenda & Deal-Making Tracks')}
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {SUMMIT_TRACKS.map((session, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl bg-[#F7F9F8] border border-[#0F3D2E]/10 p-6 sm:p-7 hover:border-[#0F3D2E]/35 transition-all"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                      <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0F3D2E] bg-[#7CE35B]/35 px-3 py-1 rounded-full">
                        <Clock className="w-3.5 h-3.5" />
                        {session.time}
                      </span>
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#C86D44]">
                        {session.track}
                      </span>
                    </div>
                    <h3
                      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                      className="text-xl font-extrabold text-[#0F3D2E] mb-1.5"
                    >
                      {session.title}
                    </h3>
                    <p className="text-xs font-bold text-[#0F3D2E]/75 mb-3">
                      Featuring: {session.speaker}
                    </p>
                    <p className="text-sm text-[#1E242B]/85 leading-relaxed">{session.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Summit Delegate Pass Selector */}
          <section data-site-section="passes" className="py-16 lg:py-20 bg-[#F7F9F8]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="text-center max-w-2xl mx-auto mb-12">
                <span className="text-xs font-extrabold uppercase tracking-widest text-[#0F3D2E]">
                  Delegate &amp; Founder Registration
                </span>
                <h2
                  style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                  className="text-3xl font-extrabold text-[#0F3D2E] mt-2"
                >
                  Select Your Summit Pass
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {SUMMIT_PASSES.map((pass, idx) => (
                  <div
                    key={idx}
                    className="rounded-3xl bg-white border-2 border-[#0F3D2E]/10 p-7 flex flex-col justify-between shadow-sm hover:border-[#0F3D2E] transition-all"
                  >
                    <div>
                      <span
                        style={{
                          backgroundColor: pass.accent,
                          color: pass.accent === '#7CE35B' ? '#0F3D2E' : '#FFFFFF'
                        }}
                        className="inline-block text-[10px] font-extrabold uppercase tracking-wider px-3 py-1 rounded-full mb-4"
                      >
                        {pass.tag}
                      </span>
                      <h3
                        style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                        className="text-xl font-extrabold text-[#0F3D2E]"
                      >
                        {pass.name}
                      </h3>
                      <div className="text-sm font-bold text-[#C86D44] mt-1 pb-4 border-b border-[#0F3D2E]/10">
                        {pass.price}
                      </div>
                      <ul className="space-y-3 my-5">
                        {pass.perks.map((perk, pIdx) => (
                          <li key={pIdx} className="flex items-start gap-2.5 text-sm text-[#1E242B]/85">
                            <Check className="fieldframe-check" aria-hidden="true" strokeWidth={2.35} />
                            <span>{perk}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <button
                      onClick={() =>
                        idx === 2
                          ? openPartnershipModal('Summit Sponsorship & Deal Room')
                          : openApplicationModal({
                              programTrack: `Summit Pass: ${pass.name}`
                            })
                      }
                      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                      className={`w-full py-3.5 rounded-xl font-extrabold text-sm transition-all cursor-pointer ${
                        idx === 0
                          ? 'bg-[#7CE35B] text-[#0F3D2E] hover:brightness-95'
                          : 'bg-[#0F3D2E] text-white hover:brightness-110'
                      }`}
                    >
                      {idx === 2 ? 'Book Corporate Delegate Table' : 'Apply for Pass →'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </section>
                  </PageAssembly>
        </main>
      )}

      {/* ===================================================================== */}
      {/* VIEW 4: CORPORATE & ESD PARTNERSHIPS (DEDICATED INSTITUTIONAL PAGE)   */}
      {/* ===================================================================== */}
      {!dynamicRoute && activePage === 'corporate' && (
        <main id="main-content" tabIndex={-1} className="flex-1 mc-corporate">
          <PageAssembly page={activePage} rows={assemblyRows} editor={editor}>
          <section data-site-section="hero" className="mc-inner-hero mc-corporate-hero bg-[#0F3D2E] text-white py-16 lg:py-20">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <Photo src={harvestPhoto} alt="Fresh produce arranged at Oranjezicht City Farm" eager/>
              <div className="max-w-3xl space-y-5">
                <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 text-[#7CE35B] text-xs font-extrabold uppercase tracking-wider">
                  <Building2 className="w-3.5 h-3.5" />
                  {override('hero','eyebrow','West Tower, Nelson Mandela Square, Sandton')}
                </span>
                <h1 tabIndex={-1}
                  style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                  className="text-4xl sm:text-5xl font-extrabold text-white tracking-tight leading-tight"
                >
{override('hero','heading',<>Corporate ESD, DFI &amp; Institutional{' '}<span className="text-[#7CE35B]">Partnerships</span></>)}
                </h1>
                <p className="text-lg text-[#D4E3DC] leading-relaxed">
{override('hero','body','Agrydev serves as an agile, audit-ready implementation partner for South African corporates, Development Finance Institutions (DFIs), and government agencies committed to measurable youth employment, food security, and supply-chain transformation.')}
                </p>
                <div className="pt-2">
                  <button
                    onClick={() => openPartnershipModal()}
                    style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                    className="px-7 py-4 rounded-2xl bg-[#7CE35B] text-[#0F3D2E] font-extrabold text-base hover:brightness-95 transition-all inline-flex items-center gap-2 cursor-pointer"
                  >
                    Schedule a Sandton Executive Briefing
                    <ArrowRight className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </div>
          </section>

          <section data-site-section="services" className="py-16 lg:py-20 bg-[#F7F9F8]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 gap-6">
              {[
                {
                  title: override('enterprise','heading','Enterprise & Supplier Development (ESD)'),
                  model: override('enterprise','eyebrow','ESD Cohort Sponsorship'),
                  icon: Building2,
                  desc: override('enterprise','body','Turnkey incubation cohorts that develop compliant, black-owned and youth-led agricultural suppliers ready to plug directly into corporate procurement value chains.'),
                  deliverables: [
                    'Full B-BBEE ESD reporting metrics & quarterly impact audits',
                    'CIPC, SARS, and food-safety compliance readiness',
                    'Dedicated cohort branding at Youth Agri-Culture Camps'
                  ]
                },
                {
                  title: 'Government & Municipal Food Security',
                  model: 'Municipal Food Security',
                  icon: Landmark,
                  desc: 'Rapid deployment of urban farming tunnels, youth agri-skills academies, and community agro-processing hubs across metropolitan and peri-urban wards.',
                  deliverables: [
                    '2027 Agric Youth Culture Development ward-level recruitment',
                    'Hyper-local urban food production & job creation tracking',
                    'Post-training Farmers Club retention & market linkage'
                  ]
                },
                {
                  title: 'DFIs & Impact Investment Pipelines',
                  model: 'DFI Investment Pipeline',
                  icon: TrendingUp,
                  desc: 'We de-risk early-stage agricultural capital deployment by providing pre-investment technical agronomy, unit-economics modeling, and ongoing mentorship.',
                  deliverables: [
                    'Vetted, bankable deal flow of incubated agribusinesses',
                    'Digital yield telemetry & financial transparency reporting',
                    'Agro-processing value addition to protect borrower margins'
                  ]
                },
                {
                  title: 'Agritech, Input & Summit Sponsorships',
                  model: 'Summit Sponsorship',
                  icon: Cpu,
                  desc: 'Structured field-testing, bulk distribution, and brand showcase opportunities across our growing network of youth, urban, and small-scale commercial farmers.',
                  deliverables: [
                    'Product integration in Agri-Skills Academy & Youth Camps',
                    'VIP Deal Room & Expo presence at the Development Summit',
                    'Direct feedback loops from active emerging growers'
                  ]
                }
              ].map((item, idx) => {
                const Icon = item.icon;
                return (
                  <div
                    key={idx}
                    className="rounded-3xl bg-white border border-[#0F3D2E]/12 p-7 sm:p-8 flex flex-col justify-between shadow-xs"
                  >
                    <div>
                      <div className="w-12 h-12 rounded-2xl bg-[#0F3D2E] text-[#7CE35B] flex items-center justify-center mb-5">
                        <Icon className="w-6 h-6" />
                      </div>
                      <h3
                        style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                        className="text-2xl font-extrabold text-[#0F3D2E] mb-2.5"
                      >
                        {item.title}
                      </h3>
                      <p className="text-sm sm:text-base text-[#1E242B]/85 leading-relaxed mb-5">
                        {item.desc}
                      </p>
                      <ul className="space-y-2.5 mb-6">
                        {item.deliverables.map((del, dIdx) => (
                          <li key={dIdx} className="flex items-start gap-2.5 text-sm text-[#1E242B]">
                            <Check className="fieldframe-check" aria-hidden="true" strokeWidth={2.35} />
                            <span>{del}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <button
                      onClick={() => openPartnershipModal(item.model)}
                      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                      className="w-full py-3.5 rounded-xl bg-[#0F3D2E] text-white font-bold text-sm hover:brightness-110 transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      Inquire on {item.model}
                      <ArrowRight className="w-4 h-4 text-[#7CE35B]" />
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
                  </PageAssembly>
        </main>
      )}

      {/* ===================================================================== */}
      {/* CORPORATE FOOTER                                                      */}
      {/* ===================================================================== */}
      {!dynamicRoute && activePage === 'photo-credits' && (
        <main id="main-content" tabIndex={-1} className="fieldframe-attribution flex-1">
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8" aria-labelledby="fieldframe-attribution-title">
            <h1 id="fieldframe-attribution-title" tabIndex={-1}>Image attribution</h1>
            <p>Illustrations depict the homepage market garden, youth training, summit and grower partnership scenes. The photographs listed below have been resized and cropped for the website.</p>
            <ul>{photoCredits.map(({title,source,Artist,LicenseShortName,LicenseUrl}) => (
              <li key={source}>
                <a href={source}>{title}</a>
                <p>{Artist} · <a href={LicenseUrl}>{LicenseShortName}</a></p>
              </li>
            ))}</ul>
            <RouteLink page="home" onNavigate={navigateToPage} className="fieldframe-attribution-back">Back to home <ArrowRight /></RouteLink>
          </section>
        </main>
      )}
      {!editor&&!policy&&<ContactSection privacyHref={localHref(nativePaths.privacy)}/>}
      <footer className="bg-[#0F3D2E] text-white border-t border-white/10 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10">
            {/* Brand Column */}
            <div className="lg:col-span-5 space-y-4">
              <AgrydevLogo variant="dark" showTagline={true} />
              <p className="text-sm text-[#C7D8D1] leading-relaxed max-w-md pt-2">
                Agrydev is a modern, commercially-driven agricultural development company
                championing Agri Youth Culture Development and empowering youth, urban, and
                small-scale farmers across South Africa.
              </p>
              <div className="pt-2 flex flex-wrap gap-2.5">
                <button
                  onClick={() => openApplicationModal()}
                  className="px-4 py-2.5 rounded-xl bg-[#7CE35B] text-[#0F3D2E] text-xs font-extrabold hover:brightness-95 transition-all cursor-pointer"
                >
                  Join Farmers Club
                </button>
                <button
                  onClick={() => openPartnershipModal()}
                  className="px-4 py-2.5 rounded-xl border border-white/25 text-white text-xs font-bold hover:bg-white/10 transition-all cursor-pointer"
                >
                  Schedule Sandton Briefing
                </button>
              </div>
            </div>

            {/* Quick Navigation Across All Pages */}
            <div className="lg:col-span-3 space-y-3">
              <h4
                style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                className="text-xs font-extrabold uppercase tracking-widest text-[#7CE35B]"
              >
                Explore Agrydev
              </h4>
              <ul className="space-y-2.5 text-sm text-[#D1DFD9]">
                <li>
                  <RouteLink
                    page={'home'} onNavigate={navigateToPage}
                    className="hover:text-[#7CE35B] transition-colors cursor-pointer"
                  >
                    Home &amp; 5-Pillar Ecosystem
                  </RouteLink>
                </li>
                <li>
                  <RouteLink
                    page={'camps'} onNavigate={navigateToPage}
                    className="hover:text-[#7CE35B] transition-colors cursor-pointer"
                  >
                    Youth Agri-Culture Camps (2027)
                  </RouteLink>
                </li>
                <li>
                  <RouteLink
                    page={'summit'} onNavigate={navigateToPage}
                    className="hover:text-[#7CE35B] transition-colors cursor-pointer"
                  >
                    Agric Youth Culture Development Summit
                  </RouteLink>
                </li>
                <li>
                  <RouteLink
                    page={'corporate'} onNavigate={navigateToPage}
                    className="hover:text-[#7CE35B] transition-colors cursor-pointer"
                  >
                    Corporate ESD &amp; DFI Partnerships
                  </RouteLink>
                </li>
                <li>
                  <button
                    onClick={() => openApplicationModal()}
                    className="hover:text-[#7CE35B] transition-colors cursor-pointer"
                  >
                    Farmers Club Application Portal
                  </button>
                </li>
                {import.meta.env.VITE_AGRY_PUBLIC_CMS_ENABLE==='1'&&<><li><a href={localHref(cmsPaths.blog)} className="hover:text-[#7CE35B] transition-colors">AGRYDEV Journal</a></li><li><a href={localHref(cmsPaths.pages)} className="hover:text-[#7CE35B] transition-colors">More from AGRYDEV</a></li></>}
              </ul>
            </div>

            {/* Official Headquarters Contact Block */}
            <div className="lg:col-span-4 space-y-3">
              <h4
                style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                className="text-xs font-extrabold uppercase tracking-widest text-[#C86D44]"
              >
                Sandton Headquarters
              </h4>
              <div className="space-y-2.5 text-sm text-[#D1DFD9]">
                <p className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-[#7CE35B] shrink-0 mt-1" />
                  <span>
                    West Tower, 2nd Floor, Nelson Mandela Square, Maude St, Sandown, Sandton,
                    Johannesburg, 2146
                  </span>
                </p>
                <p className="flex items-center gap-2.5">
                  <Phone className="w-4 h-4 text-[#7CE35B] shrink-0" />
                  <a href="tel:+27101438540" className="hover:text-white">
                    +27 10 143 8540
                  </a>
                </p>
                <p className="flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-[#7CE35B] shrink-0" />
                  <span>
                    General:{' '}
                    <a href="mailto:info@agrydev.co.za" className="text-white hover:underline">
                      info@agrydev.co.za
                    </a>
                  </span>
                </p>
                <p className="flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-[#7CE35B] shrink-0" />
                  <span>
                    Farmers Club:{' '}
                    <a href="mailto:club@agrydev.co.za" className="text-white hover:underline">
                      club@agrydev.co.za
                    </a>
                  </span>
                </p>
                <p className="flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-[#C86D44] shrink-0" />
                  <span>
                    Partnerships:{' '}
                    <a href="mailto:partners@agrydev.co.za" className="text-white hover:underline">
                      partners@agrydev.co.za
                    </a>
                  </span>
                </p>
                <p className="flex items-center gap-2.5">
                  <Globe className="w-4 h-4 text-[#7CE35B] shrink-0" />
                  <span>www.agrydev.co.za</span>
                </p>
              </div>
            </div>
          </div>

          <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#9BB5AA]">
            <p>
              © {new Date().getFullYear()} Agrydev. All rights reserved. Cultivating the Future of
              Agribusiness. <span className="block">Website by Ndivhuwo Mamukhwana</span>
            </p>
            <div className="fieldframe-footer-utilities">
              <p>West Tower, 2nd Floor, Nelson Mandela Square, Sandton</p>
              <a className="studio-route" href={localHref(nativePaths.terms)}>{legalPages.terms.title}</a>
              <a className="studio-route" href={localHref(nativePaths.privacy)}>{legalPages.privacy.title}</a>
              {!editor && <AnalyticsPreferences scope={seoScope} privacyHref={localHref(nativePaths.privacy)} />}
            </div>
          </div>
        </div>
      </footer>

      {/* ===================================================================== */}
      {/* MODAL 1: AGRYDEV FARMERS CLUB & YOUTH PROGRAM APPLICATION MODAL       */}
      {/* ===================================================================== */}
      {(clubModalOpen || partnerModalOpen) && (
        <div role="dialog" aria-modal="true" aria-labelledby="agry-contact-title" className="mc-dialog fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70">
          <div className="agry-contact-panel">
            <button type="button" className="agry-contact-close" aria-label="Close" onClick={() => { setClubModalOpen(false); setPartnerModalOpen(false); }}><X aria-hidden="true"/></button>
            <h2 id="agry-contact-title">{clubModalOpen ? 'Farmers Club & programme registration' : 'Corporate & ESD partnership enquiry'}</h2>
            <EnquiryForm privacyHref={localHref(nativePaths.privacy)} key={inquiry} kind={clubModalOpen ? 'registration' : 'partnership'} context={inquiry}/>
          </div>
        </div>
      )}
    </div>
  );
}
