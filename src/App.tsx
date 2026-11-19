import React, { useState, useEffect } from 'react';
import {
  ArrowRight,
  CheckCircle2,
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
  Star,
  Printer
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

/**
 * Bright Custom Hero Illustration Card:
 * Modern Hydroponics, Agritech Tablet Analytics & Sandton-to-Farm Growth Vector Scene
 */
const HeroAgritechIllustration = ({ onOpenCamp, onOpenClub }) => {
  return (
    <div className="relative rounded-3xl bg-white border-2 border-[#0F3D2E]/10 shadow-2xl shadow-[#0F3D2E]/10 p-6 sm:p-7 overflow-hidden">
      {/* Bright Top Accent Gradient Strip */}
      <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-[#0F3D2E] via-[#7CE35B] to-[#C86D44]" />

      {/* Header Row */}
      <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#0F3D2E]/10">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[#7CE35B]/25 text-[#0F3D2E]">
            <Sun className="w-5 h-5" />
          </span>
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#C86D44] block">
              2027 Intake Now Open
            </span>
            <h3
              style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
              className="text-base font-extrabold text-[#0F3D2E]"
            >
              Next-Gen Agri Ecosystem
            </h3>
          </div>
        </div>
        <span className="px-3 py-1 rounded-full bg-[#0F3D2E] text-[#7CE35B] text-[11px] font-bold tracking-wide">
          Closes 6 Jan 2027
        </span>
      </div>

      {/* Custom SVG Vector Scene: Greenhouse Hydroponics + Skyline + Smart Analytics */}
      <div className="my-5 rounded-2xl bg-gradient-to-br from-[#EDF9E8] via-[#F7F9F8] to-[#FDF3EE] border border-[#0F3D2E]/10 p-4 relative overflow-hidden">
        <svg
          viewBox="0 0 460 205"
          className="w-full h-auto block"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          role="img"
          aria-label="Modern Hydroponic Greenhouse and Sandton Skyline Agritech Illustration"
        >
          {/* Sun & Warm Radiance */}
          <circle cx="395" cy="42" r="24" fill="#7CE35B" fillOpacity="0.35" />
          <circle cx="395" cy="42" r="14" fill="#C86D44" />

          {/* Sandton Architectural Silhouette (Background Right) */}
          <rect x="305" y="68" width="24" height="92" rx="4" fill="#0F3D2E" fillOpacity="0.14" />
          <rect x="334" y="48" width="30" height="112" rx="4" fill="#0F3D2E" fillOpacity="0.22" />
          <rect x="369" y="76" width="22" height="84" rx="4" fill="#0F3D2E" fillOpacity="0.14" />

          {/* Modern Hydroponic Greenhouse Frame */}
          <path
            d="M28 160V94L135 44L242 94V160H28Z"
            fill="#FFFFFF"
            stroke="#0F3D2E"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path d="M135 44V160" stroke="#0F3D2E" strokeWidth="1.5" strokeDasharray="4 4" />
          <path d="M82 69V160" stroke="#0F3D2E" strokeWidth="1.5" strokeOpacity="0.3" />
          <path d="M188 69V160" stroke="#0F3D2E" strokeWidth="1.5" strokeOpacity="0.3" />

          {/* Vertical Hydroponic Towers Inside Greenhouse */}
          {[58, 108, 162, 212].map((xPos, i) => (
            <g key={i}>
              <rect x={xPos - 6} y="88" width="12" height="70" rx="6" fill="#E6EFEA" />
              <circle cx={xPos - 8} cy="102" r="6" fill="#7CE35B" />
              <circle cx={xPos + 8} cy="112" r="6" fill="#0F3D2E" />
              <circle cx={xPos - 8} cy="126" r="6" fill="#7CE35B" />
              <circle cx={xPos + 8} cy="138" r="6" fill="#7CE35B" />
            </g>
          ))}

          {/* Receding Crop Rows Foreground */}
          <path
            d="M16 178C125 154 275 148 444 152"
            stroke="#0F3D2E"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <path
            d="M16 192C135 166 285 160 444 166"
            stroke="#7CE35B"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d="M65 202C175 180 305 174 444 180"
            stroke="#C86D44"
            strokeWidth="3.5"
            strokeLinecap="round"
          />

          {/* Floating Digital Agritech Tablet Badge */}
          <g transform="translate(248, 86)">
            <rect
              x="0"
              y="0"
              width="184"
              height="68"
              rx="14"
              fill="#0F3D2E"
              stroke="#7CE35B"
              strokeWidth="2"
            />
            <text x="16" y="24" fill="#7CE35B" fontSize="10" fontWeight="700" fontFamily="sans-serif">
              SMART YIELD TELEMETRY
            </text>
            <text x="16" y="44" fill="#FFFFFF" fontSize="15" fontWeight="800" fontFamily="sans-serif">
              +3.4x Commercial Margin
            </text>
            <rect x="16" y="53" width="110" height="5" rx="2.5" fill="#7CE35B" />
            <rect x="132" y="53" width="34" height="5" rx="2.5" fill="#C86D44" />
          </g>
        </svg>
      </div>

      {/* Bright Quick-Access Cards inside Hero */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <button
          onClick={onOpenCamp}
          className="p-3.5 rounded-2xl bg-[#F7F9F8] hover:bg-[#7CE35B]/20 border border-[#0F3D2E]/10 text-left transition-all group cursor-pointer"
        >
          <div className="flex items-center justify-between mb-1">
            <Tent className="w-4 h-4 text-[#C86D44]" />
            <ChevronRight className="w-4 h-4 text-[#0F3D2E] group-hover:translate-x-0.5 transition-transform" />
          </div>
          <div
            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
            className="text-sm font-extrabold text-[#0F3D2E]"
          >
            Youth Agri Camps
          </div>
          <div className="text-[11px] text-[#1E242B]/70 mt-0.5">
            Hands-on 2027 bootcamps
          </div>
        </button>

        <button
          onClick={onOpenClub}
          className="p-3.5 rounded-2xl bg-[#F7F9F8] hover:bg-[#7CE35B]/20 border border-[#0F3D2E]/10 text-left transition-all group cursor-pointer"
        >
          <div className="flex items-center justify-between mb-1">
            <Users className="w-4 h-4 text-[#0F3D2E]" />
            <ChevronRight className="w-4 h-4 text-[#0F3D2E] group-hover:translate-x-0.5 transition-transform" />
          </div>
          <div
            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
            className="text-sm font-extrabold text-[#0F3D2E]"
          >
            Farmers Club
          </div>
          <div className="text-[11px] text-[#1E242B]/70 mt-0.5">
            Direct off-taker network
          </div>
        </button>
      </div>

      {/* Bottom Metric Pill Bar */}
      <div className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-[#0F3D2E] text-white text-xs">
        <span className="font-semibold text-[#D8E7E0]">5-Pillar Commercial Pathway</span>
        <span className="font-extrabold text-[#7CE35B]">7-Day Member Onboarding →</span>
      </div>
    </div>
  );
};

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

export default function App() {
  // Active Top-Level Page View ('home' | 'camps' | 'summit' | 'corporate')
  const [activePage, setActivePage] = useState('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Interactive Section States
  const [activeSegmentId, setActiveSegmentId] = useState('youth');
  const [activePillarIdx, setActivePillarIdx] = useState(0);
  const [activeCampId, setActiveCampId] = useState('hydroponics');

  // Farmers Club & Youth Program Application Modal State
  const [clubModalOpen, setClubModalOpen] = useState(false);
  const [clubStep, setClubStep] = useState(1);
  const [clubSubmittedId, setClubSubmittedId] = useState(null);
  const [clubError, setClubError] = useState('');
  const [clubForm, setClubForm] = useState({
    fullName: '',
    age: '',
    phone: '',
    email: '',
    cityProvince: '',
    category: 'Agri-Youth / Aspiring Founder',
    programTrack: '2027 Agric Youth Culture Development Program (Closes 6 Jan 2027)',
    stage: 'Ideation / Pre-Launch',
    landAccess: 'Yes — Urban Backyard / Rooftop',
    growingSize: '',
    priorities: ['Practical Agri-Skills & Agronomy Training', 'Commercial Off-Taker & Market Linkages'],
    bottleneck: '',
    popiaConsent: false
  });

  // Corporate & ESD Partnership Briefing Modal State
  const [partnerModalOpen, setPartnerModalOpen] = useState(false);
  const [partnerSubmittedRef, setPartnerSubmittedRef] = useState(null);
  const [partnerError, setPartnerError] = useState('');
  const [partnerForm, setPartnerForm] = useState({
    organization: '',
    contactName: '',
    roleTitle: '',
    email: '',
    phone: '',
    partnershipType: 'ESD Cohort Sponsorship',
    cohortScale: '25 – 50 Youth / Emerging Growers',
    meetingFormat: 'West Tower, Nelson Mandela Square (Sandton HQ)',
    notes: ''
  });

  // Load Plus Jakarta Sans & Inter fonts
  useEffect(() => {
    const link = document.createElement('link');
    link.href =
      'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap';
    link.rel = 'stylesheet';
    document.head.appendChild(link);
    return () => {
      document.head.removeChild(link);
    };
  }, []);

  const navigateToPage = (pageId) => {
    setActivePage(pageId);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openApplicationModal = ({ category = null, programTrack = null } = {}) => {
    setClubForm((prev) => ({
      ...prev,
      category: category || prev.category,
      programTrack: programTrack || prev.programTrack
    }));
    setClubStep(1);
    setClubSubmittedId(null);
    setClubError('');
    setClubModalOpen(true);
    setMobileMenuOpen(false);
  };

  const openPartnershipModal = (preselectedType = null) => {
    if (preselectedType) {
      setPartnerForm((prev) => ({ ...prev, partnershipType: preselectedType }));
    }
    setPartnerSubmittedRef(null);
    setPartnerError('');
    setPartnerModalOpen(true);
    setMobileMenuOpen(false);
  };

  const togglePriority = (priority) => {
    setClubForm((prev) => {
      const exists = prev.priorities.includes(priority);
      if (exists) {
        return { ...prev, priorities: prev.priorities.filter((p) => p !== priority) };
      }
      if (prev.priorities.length >= 3) {
        return { ...prev, priorities: [...prev.priorities.slice(1), priority] };
      }
      return { ...prev, priorities: [...prev.priorities, priority] };
    });
  };

  const handleClubNextStep = () => {
    if (!clubForm.fullName.trim() || !clubForm.phone.trim() || !clubForm.email.trim()) {
      setClubError('Please enter your full name, mobile/WhatsApp number, and email address.');
      return;
    }
    setClubError('');
    setClubStep(2);
  };

  const handleClubSubmit = (e) => {
    e.preventDefault();
    if (!clubForm.popiaConsent) {
      setClubError('Please confirm the POPIA consent & commercial code declaration to complete your registration.');
      return;
    }
    setClubError('');
    const randomCode = Math.floor(1000 + Math.random() * 9000);
    setClubSubmittedId(`AGD-2027-${randomCode}`);
  };

  const handlePartnerSubmit = (e) => {
    e.preventDefault();
    if (!partnerForm.contactName.trim() || !partnerForm.organization.trim() || !partnerForm.email.trim()) {
      setPartnerError('Please complete your organization name, contact person, and corporate email.');
      return;
    }
    setPartnerError('');
    const randomCode = Math.floor(100 + Math.random() * 900);
    setPartnerSubmittedRef(`ESD-SDN-${randomCode}`);
  };

  const activeSegment = TARGET_MARKETS.find((m) => m.id === activeSegmentId) || TARGET_MARKETS[0];
  const activePillar = ECOSYSTEM_PILLARS[activePillarIdx];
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
      className="min-h-screen flex flex-col antialiased selection:bg-[#7CE35B] selection:text-[#0F3D2E]"
    >
      {/* TOP ANNOUNCEMENT RIBBON (2027 COHORT URGENCY) */}
      <div className="bg-[#0F3D2E] text-white text-xs py-2 px-4 border-b border-white/10">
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
            className="text-[#7CE35B] hover:text-white font-extrabold inline-flex items-center gap-1 cursor-pointer"
          >
            Register Now <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* STICKY MAIN NAVIGATION BAR */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#0F3D2E]/10 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
          {/* Left: Agrydev Custom Monogram & Wordmark */}
          <button
            onClick={() => navigateToPage('home')}
            className="focus:outline-none cursor-pointer shrink-0"
          >
            <AgrydevLogo variant="light" showTagline={true} />
          </button>

          {/* Center: Interactive Multi-Page View Tabs */}
          <nav className="hidden xl:flex items-center gap-1.5 bg-[#F7F9F8] p-1.5 rounded-2xl border border-[#0F3D2E]/10">
            {NAV_TABS.map((tab) => {
              const isActive = activePage === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => navigateToPage(tab.id)}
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
                </button>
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
            aria-label="Toggle Navigation"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile / Tablet Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="xl:hidden bg-white border-b border-[#0F3D2E]/15 px-4 pt-3 pb-6 space-y-4 shadow-xl">
            <div className="flex flex-col space-y-1.5">
              {NAV_TABS.map((tab) => {
                const isActive = activePage === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => navigateToPage(tab.id)}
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
                  </button>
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
      {activePage === 'home' && (
        <main className="flex-1">
          {/* 1. BRIGHT, ENERGETIC HERO SECTION */}
          <section className="relative bg-gradient-to-br from-[#F7F9F8] via-[#FFFFFF] to-[#EAF9E4] overflow-hidden border-b border-[#0F3D2E]/10">
            {/* Subtle Geometric Vector Background Pattern (Crop Rows + Rising Architecture) */}
            <div className="absolute inset-0 pointer-events-none opacity-45">
              <svg
                className="w-full h-full"
                viewBox="0 0 1440 800"
                fill="none"
                preserveAspectRatio="xMidYMid slice"
              >
                <path d="M980 -60L1320 840" stroke="#7CE35B" strokeWidth="2.5" strokeOpacity="0.4" />
                <path d="M1040 -60L1380 840" stroke="#0F3D2E" strokeWidth="1" strokeOpacity="0.12" />
                <path d="M1180 -60L840 840" stroke="#C86D44" strokeWidth="1.5" strokeOpacity="0.25" />
                <path
                  d="M-80 680C320 560 760 520 1520 500"
                  stroke="#7CE35B"
                  strokeWidth="2"
                  strokeOpacity="0.35"
                />
                <path
                  d="M-80 730C340 600 780 560 1520 545"
                  stroke="#0F3D2E"
                  strokeWidth="1"
                  strokeOpacity="0.1"
                />
              </svg>
            </div>

            <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-16 lg:pt-16 lg:pb-20">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
                {/* Left Column */}
                <div className="lg:col-span-7 space-y-6">
                  <div className="inline-flex flex-wrap items-center gap-2 px-4 py-2 rounded-full bg-[#0F3D2E] text-white text-xs font-extrabold tracking-wider uppercase shadow-sm">
                    <Sparkles className="w-3.5 h-3.5 text-[#7CE35B]" />
                    <span>AGRI YOUTH CULTURE DEVELOPMENT • 2027 COHORT OPEN</span>
                    <span className="px-2 py-0.5 rounded-full bg-[#C86D44] text-white text-[10px]">
                      CLOSING: 6 JAN 2027
                    </span>
                  </div>

                  <h1
                    style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                    className="text-4xl sm:text-5xl lg:text-[58px] font-extrabold tracking-tight text-[#0F3D2E] leading-[1.06]"
                  >
                    Cultivating the Future of{' '}
                    <span className="relative inline-block">
                      <span className="relative z-10">Agribusiness.</span>
                      <span className="absolute bottom-1.5 left-0 right-0 h-3.5 bg-[#7CE35B]/65 -z-0 rounded-sm" />
                    </span>
                  </h1>

                  <p className="text-lg sm:text-xl text-[#1E242B]/85 leading-relaxed max-w-2xl font-normal">
                    Empowering the next generation of youth, urban, and small-scale farmers to build
                    scalable, tech-enabled, and commercially viable agricultural enterprises.
                  </p>

                  {/* Dual High-Energy CTAs */}
                  <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
                    <button
                      onClick={() => openApplicationModal()}
                      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                      className="px-7 py-4 rounded-2xl bg-[#7CE35B] text-[#0F3D2E] font-extrabold text-base shadow-lg shadow-[#7CE35B]/30 hover:brightness-95 transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      Apply for Farmers Club
                      <ArrowRight className="w-5 h-5" />
                    </button>

                    <button
                      onClick={() => navigateToPage('camps')}
                      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                      className="px-7 py-4 rounded-2xl bg-[#0F3D2E] text-white font-bold text-base shadow-md hover:brightness-110 transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      Explore 2027 Camps &amp; Summit
                      <Compass className="w-5 h-5 text-[#7CE35B]" />
                    </button>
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

                {/* Right Column: Bright Custom Agritech Hero Card */}
                <div className="lg:col-span-5">
                  <HeroAgritechIllustration
                    onOpenCamp={() => navigateToPage('camps')}
                    onOpenClub={() => openApplicationModal()}
                  />
                </div>
              </div>
            </div>

            {/* Bright Sandton-to-Soil Trust Strip */}
            <div className="bg-white/90 border-t border-[#0F3D2E]/10">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-center lg:justify-between gap-y-2 gap-x-6 text-xs sm:text-sm font-semibold text-[#0F3D2E]">
                <span className="inline-flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#C86D44] shrink-0" />
                  HQ: West Tower, Nelson Mandela Square, Sandton
                </span>
                <span className="hidden sm:inline text-[#0F3D2E]/20">•</span>
                <span className="inline-flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[#0F3D2E] shrink-0" />
                  5-Pillar Growth Ecosystem
                </span>
                <span className="hidden sm:inline text-[#0F3D2E]/20">•</span>
                <span className="inline-flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#0F3D2E] shrink-0" />
                  Youth, Small-Scale &amp; Urban Farmers
                </span>
              </div>
            </div>
          </section>

          {/* FEATURED SPOTLIGHT BANNER: 2027 CAMPS & DEVELOPMENT SUMMIT */}
          <section className="py-14 bg-white border-b border-[#0F3D2E]/10">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest text-[#C86D44]">
                    <Zap className="w-3.5 h-3.5" /> Flagship Youth Initiatives
                  </span>
                  <h2
                    style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                    className="text-2xl sm:text-3xl font-extrabold text-[#0F3D2E] mt-1"
                  >
                    Experience Agrydev Live in 2027
                  </h2>
                </div>
                <p className="text-sm text-[#1E242B]/75 max-w-md">
                  Step into our hands-on field bootcamps or connect directly with Sandton buyers and
                  investors at our annual flagship summit.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Spotlight Card 1: Youth Agri-Culture Camps */}
                <div className="rounded-3xl bg-gradient-to-br from-[#F1FBE9] to-[#FFFFFF] border-2 border-[#7CE35B] p-7 sm:p-8 flex flex-col justify-between shadow-sm hover:shadow-xl transition-all">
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
                    <button
                      onClick={() => navigateToPage('camps')}
                      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                      className="px-5 py-3 rounded-xl bg-[#0F3D2E] text-white font-bold text-sm hover:brightness-110 transition-all inline-flex items-center gap-2 cursor-pointer"
                    >
                      Explore Camp Tracks
                      <ArrowRight className="w-4 h-4 text-[#7CE35B]" />
                    </button>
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
                <div className="rounded-3xl bg-gradient-to-br from-[#FDF5F0] to-[#FFFFFF] border-2 border-[#C86D44]/50 p-7 sm:p-8 flex flex-col justify-between shadow-sm hover:shadow-xl transition-all">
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
                    <button
                      onClick={() => navigateToPage('summit')}
                      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                      className="px-5 py-3 rounded-xl bg-[#C86D44] text-white font-bold text-sm hover:brightness-95 transition-all inline-flex items-center gap-2 cursor-pointer"
                    >
                      View Summit Agenda &amp; Passes
                      <ArrowRight className="w-4 h-4" />
                    </button>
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
          <section className="py-20 bg-[#F7F9F8]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="max-w-3xl">
                <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest text-[#0F3D2E]">
                  <span className="w-8 h-[3px] bg-[#7CE35B]" />
                  Who We Serve
                </div>
                <h2
                  style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                  className="text-3xl sm:text-4xl font-extrabold text-[#0F3D2E] mt-3 tracking-tight"
                >
                  Built for Emerging Agricultural Leaders
                </h2>
                <p className="text-base sm:text-lg text-[#1E242B]/80 mt-2.5">
                  Select your grower profile below to inspect tailored training pathways,
                  value-addition deliverables, and direct market linkages.
                </p>
              </div>

              {/* Segment Selector Tabs */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-10">
                {TARGET_MARKETS.map((segment) => {
                  const IconComponent = segment.icon;
                  const isSelected = segment.id === activeSegmentId;
                  return (
                    <button
                      key={segment.id}
                      onClick={() => setActiveSegmentId(segment.id)}
                      className={`p-6 rounded-2xl text-left transition-all border-2 cursor-pointer flex flex-col justify-between ${
                        isSelected
                          ? 'bg-white border-[#0F3D2E] shadow-xl ring-4 ring-[#7CE35B]/25'
                          : 'bg-white/75 border-[#0F3D2E]/10 hover:border-[#0F3D2E]/35'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-4">
                          <span
                            className={`text-[11px] font-extrabold tracking-wider uppercase px-2.5 py-1 rounded-md ${
                              isSelected
                                ? 'bg-[#7CE35B] text-[#0F3D2E]'
                                : 'bg-[#F7F9F8] text-[#0F3D2E]'
                            }`}
                          >
                            {segment.badge}
                          </span>
                          <div
                            className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                              isSelected
                                ? 'bg-[#0F3D2E] text-[#7CE35B]'
                                : 'bg-[#F7F9F8] text-[#0F3D2E]'
                            }`}
                          >
                            <IconComponent className="w-5 h-5" />
                          </div>
                        </div>
                        <h3
                          style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                          className="text-xl font-extrabold text-[#0F3D2E] leading-snug"
                        >
                          {segment.title}
                        </h3>
                        <p className="text-sm mt-2 leading-relaxed text-[#1E242B]/75">
                          {segment.subtitle}
                        </p>
                      </div>

                      <div className="mt-5 pt-3 border-t border-[#0F3D2E]/10 text-xs font-extrabold uppercase tracking-wider flex items-center justify-between text-[#0F3D2E]">
                        <span>{isSelected ? 'Active Pathway Selected' : 'View Pathway'}</span>
                        <ChevronRight className="w-4 h-4 text-[#C86D44]" />
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Dynamic Segment Deep-Dive Card */}
              <div className="mt-6 rounded-3xl bg-white border border-[#0F3D2E]/12 p-6 sm:p-10 shadow-sm">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                  <div className="lg:col-span-5 space-y-4">
                    <span className="inline-block text-xs font-extrabold uppercase tracking-widest text-[#C86D44]">
                      Tailored Commercial Pathway
                    </span>
                    <h3
                      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                      className="text-2xl sm:text-3xl font-extrabold text-[#0F3D2E]"
                    >
                      {activeSegment.title}
                    </h3>
                    <p className="text-base text-[#1E242B]/85 leading-relaxed">
                      {activeSegment.description}
                    </p>
                    <div className="pt-2">
                      <button
                        onClick={() => openApplicationModal({ category: activeSegment.formValue })}
                        style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                        className="px-6 py-3.5 rounded-xl bg-[#7CE35B] text-[#0F3D2E] font-extrabold text-sm shadow-sm hover:brightness-95 transition-all inline-flex items-center gap-2 cursor-pointer"
                      >
                        Apply as {activeSegment.title.split('&')[0].trim()}
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div className="bg-[#FDF8F5] rounded-2xl p-6 border border-[#C86D44]/25">
                      <h4
                        style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                        className="text-xs font-extrabold uppercase tracking-wider text-[#C86D44] mb-4"
                      >
                        Bottlenecks We Eliminate
                      </h4>
                      <ul className="space-y-3">
                        {activeSegment.challengesSolved.map((item, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-2.5 text-sm text-[#1E242B]/85"
                          >
                            <span className="w-2 h-2 rounded-full bg-[#C86D44] mt-1.5 shrink-0" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="bg-[#F3FBF0] rounded-2xl p-6 border border-[#7CE35B]/50">
                      <h4
                        style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                        className="text-xs font-extrabold uppercase tracking-wider text-[#0F3D2E] mb-4"
                      >
                        Agrydev Pathway Deliverables
                      </h4>
                      <ul className="space-y-3">
                        {activeSegment.deliverables.map((item, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-2.5 text-sm text-[#1E242B]/90 font-medium"
                          >
                            <CheckCircle2 className="w-4 h-4 text-[#0F3D2E] fill-[#7CE35B] mt-0.5 shrink-0" />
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

          {/* 3. INTERACTIVE 5-PILLAR GROWTH ECOSYSTEM EXPLORER */}
          <section className="py-20 bg-white border-t border-[#0F3D2E]/10">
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

              {/* 5-Pillar Interactive Selector Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
                {ECOSYSTEM_PILLARS.map((pillar, idx) => {
                  const Icon = pillar.icon;
                  const isSelected = idx === activePillarIdx;
                  return (
                    <button
                      key={pillar.number}
                      onClick={() => setActivePillarIdx(idx)}
                      className={`p-5 rounded-2xl text-left transition-all border-2 cursor-pointer flex flex-col justify-between ${
                        isSelected
                          ? 'bg-[#0F3D2E] border-[#0F3D2E] text-white shadow-lg -translate-y-0.5'
                          : 'bg-[#F7F9F8] border-transparent hover:border-[#0F3D2E]/30 text-[#1E242B]'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-4">
                          <span
                            style={{
                              fontFamily: "'Plus Jakarta Sans', sans-serif",
                              backgroundColor: isSelected ? '#7CE35B' : pillar.badgeBg,
                              color: isSelected ? '#0F3D2E' : pillar.badgeText
                            }}
                            className="text-xs font-extrabold px-2.5 py-0.5 rounded-md"
                          >
                            {pillar.number}
                          </span>
                          <Icon
                            className={`w-5 h-5 ${
                              isSelected ? 'text-[#7CE35B]' : 'text-[#0F3D2E]'
                            }`}
                          />
                        </div>
                        <h3
                          style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                          className={`text-base font-extrabold leading-snug ${
                            isSelected ? 'text-white' : 'text-[#0F3D2E]'
                          }`}
                        >
                          {pillar.title}
                        </h3>
                      </div>
                      <p
                        className={`text-xs mt-3 font-medium ${
                          isSelected ? 'text-[#B8D4C8]' : 'text-[#1E242B]/70'
                        }`}
                      >
                        {pillar.tagline}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Active Pillar Detailed Inspection Panel */}
              <div className="mt-6 rounded-3xl bg-[#F7F9F8] border border-[#0F3D2E]/12 p-6 sm:p-10">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                  <div className="lg:col-span-6 space-y-4">
                    <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#7CE35B]/30 text-[#0F3D2E] text-xs font-extrabold uppercase tracking-wider">
                      Pillar {activePillar.number} • {activePillar.tagline}
                    </span>
                    <h3
                      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                      className="text-2xl sm:text-3xl font-extrabold text-[#0F3D2E]"
                    >
                      {activePillar.title}
                    </h3>
                    <p className="text-base text-[#1E242B]/85 leading-relaxed">
                      {activePillar.overview}
                    </p>

                    <div className="pt-2">
                      <div className="inline-flex items-center gap-3 px-4 py-3 rounded-2xl bg-white border border-[#0F3D2E]/15 shadow-xs">
                        <Award className="w-5 h-5 text-[#C86D44] shrink-0" />
                        <div>
                          <span className="block text-[10px] font-extrabold uppercase tracking-wider text-[#1E242B]/60">
                            Target Commercial Outcome
                          </span>
                          <span className="text-sm font-extrabold text-[#0F3D2E]">
                            {activePillar.outcome}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="lg:col-span-6 bg-white rounded-2xl p-6 sm:p-7 border border-[#0F3D2E]/10 shadow-xs">
                    <h4
                      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                      className="text-xs font-extrabold uppercase tracking-wider text-[#0F3D2E] mb-4"
                    >
                      Key Deliverables &amp; Curriculum Modules
                    </h4>
                    <div className="space-y-3">
                      {activePillar.modules.map((mod, idx) => (
                        <div
                          key={idx}
                          className="flex items-start gap-3 p-3.5 rounded-xl bg-[#F7F9F8] border border-[#0F3D2E]/8"
                        >
                          <div className="w-6 h-6 rounded-lg bg-[#0F3D2E] text-[#7CE35B] font-extrabold text-xs flex items-center justify-center shrink-0 mt-0.5">
                            {idx + 1}
                          </div>
                          <p className="text-sm font-medium text-[#1E242B] leading-snug">{mod}</p>
                        </div>
                      ))}
                    </div>
                    <div className="mt-5 pt-4 border-t border-[#0F3D2E]/10 flex items-center justify-between">
                      <span className="text-xs font-medium text-[#1E242B]/70">
                        Included in Farmers Club &amp; 2027 Cohort
                      </span>
                      <button
                        onClick={() => openApplicationModal()}
                        className="text-xs font-extrabold text-[#0F3D2E] hover:text-[#C86D44] inline-flex items-center gap-1 cursor-pointer"
                      >
                        Apply for Access <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 6. CORPORATE & ESD PARTNERSHIP CALLOUT STRIP */}
          <section className="py-16 bg-[#0F3D2E] text-white">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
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
                  className="px-6 py-4 rounded-xl bg-[#7CE35B] text-[#0F3D2E] font-extrabold text-sm hover:brightness-95 transition-all inline-flex items-center gap-2 cursor-pointer"
                >
                  Schedule Sandton Briefing
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => navigateToPage('corporate')}
                  className="px-6 py-4 rounded-xl border border-white/25 text-white font-bold text-sm hover:bg-white/10 transition-all cursor-pointer"
                >
                  Explore ESD Models
                </button>
              </div>
            </div>
          </section>
        </main>
      )}

      {/* ===================================================================== */}
      {/* VIEW 2: YOUTH AGRI-CULTURE CAMPS (DEDICATED INTERACTIVE PAGE)         */}
      {/* ===================================================================== */}
      {activePage === 'camps' && (
        <main className="flex-1">
          {/* Bright Camp Hero */}
          <section className="bg-gradient-to-br from-[#EAF9E4] via-[#FFFFFF] to-[#FDF4EE] border-b border-[#0F3D2E]/10 py-14 lg:py-20">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
                <div className="lg:col-span-7 space-y-5">
                  <div className="inline-flex flex-wrap items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#0F3D2E] text-[#7CE35B] text-xs font-extrabold uppercase tracking-wider">
                    <Tent className="w-3.5 h-3.5" />
                    <span>2027 Cohort Registrations Open • Closing: 6 January 2027</span>
                  </div>
                  <h1
                    style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                    className="text-4xl sm:text-5xl font-extrabold text-[#0F3D2E] tracking-tight leading-tight"
                  >
                    Youth Agri-Culture <span className="text-[#C86D44]">Camps</span>
                  </h1>
                  <p className="text-lg text-[#1E242B]/85 leading-relaxed max-w-2xl">
                    High-energy, hands-on multi-day bootcamps designed for young South Africans
                    (18–35) ready to master modern hydroponic cultivation, agritech sensors &amp;
                    drones, agro-processing food labs, and bankable business modeling.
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
          <section className="py-16 lg:py-20 bg-[#F7F9F8]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="max-w-2xl mb-10">
                <span className="text-xs font-extrabold uppercase tracking-widest text-[#C86D44]">
                  Choose Your Bootcamp Focus
                </span>
                <h2
                  style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                  className="text-3xl font-extrabold text-[#0F3D2E] mt-2"
                >
                  Interactive Youth Camp Track Explorer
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
                            <CheckCircle2 className="w-4 h-4 text-[#0F3D2E] fill-[#7CE35B] mt-0.5 shrink-0" />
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
        </main>
      )}

      {/* ===================================================================== */}
      {/* VIEW 3: AGRIC YOUTH CULTURE DEVELOPMENT SUMMIT (DEDICATED PAGE)       */}
      {/* ===================================================================== */}
      {activePage === 'summit' && (
        <main className="flex-1">
          {/* Summit Hero */}
          <section className="bg-gradient-to-br from-[#FFFFFF] via-[#F7F9F8] to-[#FCEEE7] border-b border-[#0F3D2E]/10 py-14 lg:py-20">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="max-w-3xl space-y-5">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#C86D44] text-white text-xs font-extrabold uppercase tracking-wider">
                  <Mic2 className="w-3.5 h-3.5" />
                  <span>Flagship Annual Gathering • Sandton, Johannesburg</span>
                </div>
                <h1
                  style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                  className="text-4xl sm:text-5xl font-extrabold text-[#0F3D2E] tracking-tight leading-tight"
                >
                  Agric Youth Culture Development{' '}
                  <span className="text-[#C86D44]">Summit</span>
                </h1>
                <p className="text-lg text-[#1E242B]/85 leading-relaxed">
                  Bridging Sandton capital and grassroots agricultural innovation. A high-impact
                  full-day summit uniting young agri-founders, corporate ESD directors, DFIs,
                  agritech pioneers, and retail fresh-produce buyers under one roof.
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
          <section className="py-16 bg-white border-b border-[#0F3D2E]/10">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="mb-10">
                <span className="text-xs font-extrabold uppercase tracking-widest text-[#C86D44]">
                  Full-Day Program Architecture
                </span>
                <h2
                  style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                  className="text-3xl font-extrabold text-[#0F3D2E] mt-2"
                >
                  Summit Agenda &amp; Deal-Making Tracks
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
          <section className="py-16 lg:py-20 bg-[#F7F9F8]">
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
                            <CheckCircle2 className="w-4 h-4 text-[#0F3D2E] fill-[#7CE35B] mt-0.5 shrink-0" />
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
        </main>
      )}

      {/* ===================================================================== */}
      {/* VIEW 4: CORPORATE & ESD PARTNERSHIPS (DEDICATED INSTITUTIONAL PAGE)   */}
      {/* ===================================================================== */}
      {activePage === 'corporate' && (
        <main className="flex-1">
          <section className="bg-[#0F3D2E] text-white py-16 lg:py-20">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="max-w-3xl space-y-5">
                <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 text-[#7CE35B] text-xs font-extrabold uppercase tracking-wider">
                  <Building2 className="w-3.5 h-3.5" />
                  West Tower, Nelson Mandela Square, Sandton
                </span>
                <h1
                  style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                  className="text-4xl sm:text-5xl font-extrabold text-white tracking-tight leading-tight"
                >
                  Corporate ESD, DFI &amp; Institutional{' '}
                  <span className="text-[#7CE35B]">Partnerships</span>
                </h1>
                <p className="text-lg text-[#D4E3DC] leading-relaxed">
                  Agrydev serves as an agile, audit-ready implementation partner for South African
                  corporates, Development Finance Institutions (DFIs), and government agencies
                  committed to measurable youth employment, food security, and supply-chain
                  transformation.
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

          <section className="py-16 lg:py-20 bg-[#F7F9F8]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 gap-6">
              {[
                {
                  title: 'Enterprise & Supplier Development (ESD)',
                  model: 'ESD Cohort Sponsorship',
                  icon: Building2,
                  desc: 'Turnkey incubation cohorts that develop compliant, black-owned and youth-led agricultural suppliers ready to plug directly into corporate procurement value chains.',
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
                            <CheckCircle2 className="w-4 h-4 text-[#0F3D2E] fill-[#7CE35B] mt-0.5 shrink-0" />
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
        </main>
      )}

      {/* ===================================================================== */}
      {/* CORPORATE FOOTER                                                      */}
      {/* ===================================================================== */}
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
                  <button
                    onClick={() => navigateToPage('home')}
                    className="hover:text-[#7CE35B] transition-colors cursor-pointer"
                  >
                    Home &amp; 5-Pillar Ecosystem
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => navigateToPage('camps')}
                    className="hover:text-[#7CE35B] transition-colors cursor-pointer"
                  >
                    Youth Agri-Culture Camps (2027)
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => navigateToPage('summit')}
                    className="hover:text-[#7CE35B] transition-colors cursor-pointer"
                  >
                    Agric Youth Culture Development Summit
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => navigateToPage('corporate')}
                    className="hover:text-[#7CE35B] transition-colors cursor-pointer"
                  >
                    Corporate ESD &amp; DFI Partnerships
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => openApplicationModal()}
                    className="hover:text-[#7CE35B] transition-colors cursor-pointer"
                  >
                    Farmers Club Application Portal
                  </button>
                </li>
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
              Agribusiness.
            </p>
            <p>West Tower, 2nd Floor, Nelson Mandela Square, Sandton</p>
          </div>
        </div>
      </footer>

      {/* ===================================================================== */}
      {/* MODAL 1: AGRYDEV FARMERS CLUB & YOUTH PROGRAM APPLICATION MODAL       */}
      {/* ===================================================================== */}
      {clubModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm overflow-y-auto">
          <div className="relative w-full max-w-2xl rounded-3xl bg-white shadow-2xl border border-[#0F3D2E]/15 overflow-hidden my-8">
            <div className="bg-[#0F3D2E] px-6 py-5 text-white flex items-center justify-between">
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-widest text-[#7CE35B]">
                  2027 Intake • Closing Date: 6 January 2027
                </span>
                <h3
                  style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                  className="text-xl font-extrabold text-white mt-0.5"
                >
                  Agrydev Farmers Club &amp; Youth Program Application
                </h3>
              </div>
              <button
                onClick={() => setClubModalOpen(false)}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 sm:p-8 max-h-[82vh] overflow-y-auto">
              {clubSubmittedId ? (
                /* DIGITAL MEMBERSHIP & APPLICATION RECEIPT + 4-STAGE 7-DAY ONBOARDING */
                <div className="space-y-6">
                  <div className="rounded-2xl bg-gradient-to-br from-[#0F3D2E] to-[#15523E] text-white p-6 border-2 border-[#7CE35B] shadow-lg">
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/15">
                      <AgrydevLogo variant="dark" showTagline={false} />
                      <span className="px-3 py-1 rounded-full bg-[#7CE35B] text-[#0F3D2E] text-xs font-extrabold tracking-wider uppercase">
                        Official Receipt
                      </span>
                    </div>

                    <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <span className="text-[11px] uppercase tracking-wider text-[#B6D1C5] block">
                          Applicant Name
                        </span>
                        <span className="text-lg font-extrabold text-white">
                          {clubForm.fullName}
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] uppercase tracking-wider text-[#B6D1C5] block">
                          Unique Reference Code
                        </span>
                        <span
                          style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                          className="text-lg font-extrabold text-[#7CE35B]"
                        >
                          {clubSubmittedId}
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] uppercase tracking-wider text-[#B6D1C5] block">
                          Program Track
                        </span>
                        <span className="text-xs font-bold text-white">
                          {clubForm.programTrack}
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] uppercase tracking-wider text-[#B6D1C5] block">
                          Member Category
                        </span>
                        <span className="text-xs font-bold text-[#7CE35B]">
                          {clubForm.category}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* 4-Stage 7-Day Onboarding Workflow */}
                  <div className="rounded-2xl bg-[#F7F9F8] p-5 border border-[#0F3D2E]/10">
                    <h4
                      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                      className="text-xs font-extrabold uppercase tracking-wider text-[#0F3D2E] mb-3 flex items-center gap-2"
                    >
                      <Calendar className="w-4 h-4 text-[#C86D44]" />
                      4-Stage 7-Day Member Onboarding Workflow
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="p-3.5 rounded-xl bg-white border border-[#0F3D2E]/10">
                        <span className="font-extrabold text-[#0F3D2E] block">
                          Stage 1 (Day 0) • Auto-Acknowledge
                        </span>
                        <span className="text-[#1E242B]/75">
                          Welcome Charter sent to {clubForm.email}
                        </span>
                      </div>
                      <div className="p-3.5 rounded-xl bg-white border border-[#0F3D2E]/10">
                        <span className="font-extrabold text-[#0F3D2E] block">
                          Stage 2 (Days 1–2) • Cohort Tagging
                        </span>
                        <span className="text-[#1E242B]/75">
                          Logged into {clubForm.category.split('/')[0].trim()} CRM directory
                        </span>
                      </div>
                      <div className="p-3.5 rounded-xl bg-white border border-[#0F3D2E]/10">
                        <span className="font-extrabold text-[#0F3D2E] block">
                          Stage 3 (Days 3–5) • Baseline Audit
                        </span>
                        <span className="text-[#1E242B]/75">
                          20-min induction call &amp; Digital Member ID issued
                        </span>
                      </div>
                      <div className="p-3.5 rounded-xl bg-white border border-[#0F3D2E]/10">
                        <span className="font-extrabold text-[#C86D44] block">
                          Stage 4 (Day 7) • Pillar Placement
                        </span>
                        <span className="text-[#1E242B]/75">
                          Enrolled into priority workshop &amp; off-taker channel
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="px-4 py-2.5 rounded-xl border border-[#0F3D2E]/25 text-[#0F3D2E] font-bold text-xs inline-flex items-center gap-1.5 hover:bg-[#F7F9F8] cursor-pointer"
                    >
                      <Printer className="w-4 h-4" />
                      Print / Save Receipt
                    </button>
                    <button
                      type="button"
                      onClick={() => setClubModalOpen(false)}
                      className="px-6 py-3 rounded-xl bg-[#0F3D2E] text-white font-bold text-sm hover:brightness-110 transition-all cursor-pointer"
                    >
                      Done
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleClubSubmit} className="space-y-5">
                  {/* Step Indicator */}
                  <div className="flex items-center justify-between pb-3 border-b border-[#0F3D2E]/10">
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-7 h-7 rounded-full text-xs font-extrabold flex items-center justify-center ${
                          clubStep === 1
                            ? 'bg-[#0F3D2E] text-[#7CE35B]'
                            : 'bg-[#7CE35B] text-[#0F3D2E]'
                        }`}
                      >
                        1
                      </span>
                      <span className="text-xs font-extrabold text-[#0F3D2E]">
                        Applicant &amp; Track Selection
                      </span>
                    </div>
                    <div className="h-[2px] flex-1 mx-3 bg-[#0F3D2E]/15" />
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-7 h-7 rounded-full text-xs font-extrabold flex items-center justify-center ${
                          clubStep === 2
                            ? 'bg-[#0F3D2E] text-[#7CE35B]'
                            : 'bg-[#F7F9F8] text-[#1E242B]/50 border border-[#0F3D2E]/15'
                        }`}
                      >
                        2
                      </span>
                      <span
                        className={`text-xs font-extrabold ${
                          clubStep === 2 ? 'text-[#0F3D2E]' : 'text-[#1E242B]/50'
                        }`}
                      >
                        Operation &amp; Priorities
                      </span>
                    </div>
                  </div>

                  {clubError && (
                    <div className="p-3 rounded-xl bg-[#C86D44]/15 border border-[#C86D44] text-[#8E4322] text-xs font-semibold">
                      {clubError}
                    </div>
                  )}

                  {clubStep === 1 ? (
                    <div className="space-y-4">
                      <div>
                        <label className="block text-xs font-extrabold text-[#0F3D2E] mb-1">
                          Select Program Track *
                        </label>
                        <select
                          value={clubForm.programTrack}
                          onChange={(e) =>
                            setClubForm({ ...clubForm, programTrack: e.target.value })
                          }
                          className="w-full px-3.5 py-2.5 rounded-xl border border-[#0F3D2E]/25 text-sm font-semibold text-[#0F3D2E] bg-[#F7F9F8] focus:outline-none focus:border-[#0F3D2E]"
                        >
                          <option>
                            2027 Agric Youth Culture Development Program (Closes 6 Jan 2027)
                          </option>
                          <option>Agrydev Farmers Club Membership</option>
                          <option>Youth Agri-Culture Camp (2027 Intake)</option>
                          <option>Agric Youth Culture Development Summit Pass</option>
                        </select>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="sm:col-span-2">
                          <label className="block text-xs font-extrabold text-[#0F3D2E] mb-1">
                            Full Name &amp; Surname *
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="e.g., Lerato Molefe"
                            value={clubForm.fullName}
                            onChange={(e) => setClubForm({ ...clubForm, fullName: e.target.value })}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-[#0F3D2E]/20 text-sm focus:outline-none focus:border-[#0F3D2E]"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-extrabold text-[#0F3D2E] mb-1">
                            Age (Youth Check)
                          </label>
                          <input
                            type="number"
                            min="16"
                            max="99"
                            placeholder="e.g., 24"
                            value={clubForm.age}
                            onChange={(e) => setClubForm({ ...clubForm, age: e.target.value })}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-[#0F3D2E]/20 text-sm focus:outline-none focus:border-[#0F3D2E]"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-extrabold text-[#0F3D2E] mb-1">
                            Mobile / WhatsApp Number *
                          </label>
                          <input
                            type="tel"
                            required
                            placeholder="+27 72 000 0000"
                            value={clubForm.phone}
                            onChange={(e) => setClubForm({ ...clubForm, phone: e.target.value })}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-[#0F3D2E]/20 text-sm focus:outline-none focus:border-[#0F3D2E]"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-extrabold text-[#0F3D2E] mb-1">
                            Email Address *
                          </label>
                          <input
                            type="email"
                            required
                            placeholder="name@example.co.za"
                            value={clubForm.email}
                            onChange={(e) => setClubForm({ ...clubForm, email: e.target.value })}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-[#0F3D2E]/20 text-sm focus:outline-none focus:border-[#0F3D2E]"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-extrabold text-[#0F3D2E] mb-1">
                          City / Township / Suburb &amp; Province
                        </label>
                        <input
                          type="text"
                          placeholder="e.g., Soweto / Midrand, Gauteng"
                          value={clubForm.cityProvince}
                          onChange={(e) =>
                            setClubForm({ ...clubForm, cityProvince: e.target.value })
                          }
                          className="w-full px-3.5 py-2.5 rounded-xl border border-[#0F3D2E]/20 text-sm focus:outline-none focus:border-[#0F3D2E]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-extrabold text-[#0F3D2E] mb-1.5">
                          Member Category
                        </label>
                        <div className="grid grid-cols-1 gap-2">
                          {[
                            'Agri-Youth / Aspiring Founder',
                            'Urban / Peri-Urban Farmer',
                            'Small-Scale / Emerging Commercial Farmer'
                          ].map((cat) => (
                            <label
                              key={cat}
                              className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer text-sm transition-all ${
                                clubForm.category === cat
                                  ? 'bg-[#7CE35B]/20 border-[#0F3D2E] text-[#0F3D2E] font-bold'
                                  : 'border-[#0F3D2E]/15 text-[#1E242B]'
                              }`}
                            >
                              <input
                                type="radio"
                                name="category"
                                checked={clubForm.category === cat}
                                onChange={() => setClubForm({ ...clubForm, category: cat })}
                                className="accent-[#0F3D2E]"
                              />
                              {cat}
                            </label>
                          ))}
                        </div>
                      </div>

                      <div className="pt-2 flex justify-end">
                        <button
                          type="button"
                          onClick={handleClubNextStep}
                          className="px-6 py-3 rounded-xl bg-[#0F3D2E] text-white font-bold text-sm hover:brightness-110 transition-all inline-flex items-center gap-2 cursor-pointer"
                        >
                          Continue to Operation &amp; Priorities
                          <ArrowRight className="w-4 h-4 text-[#7CE35B]" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-extrabold text-[#0F3D2E] mb-1">
                            Operation Stage
                          </label>
                          <select
                            value={clubForm.stage}
                            onChange={(e) => setClubForm({ ...clubForm, stage: e.target.value })}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-[#0F3D2E]/20 text-sm bg-white focus:outline-none focus:border-[#0F3D2E]"
                          >
                            <option>Ideation / Pre-Launch</option>
                            <option>Active Grower — Informal</option>
                            <option>Registered Agribusiness (CIPC)</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-extrabold text-[#0F3D2E] mb-1">
                            Growing Space / Land Access
                          </label>
                          <select
                            value={clubForm.landAccess}
                            onChange={(e) =>
                              setClubForm({ ...clubForm, landAccess: e.target.value })
                            }
                            className="w-full px-3.5 py-2.5 rounded-xl border border-[#0F3D2E]/20 text-sm bg-white focus:outline-none focus:border-[#0F3D2E]"
                          >
                            <option>Yes — Urban Backyard / Rooftop</option>
                            <option>Yes — Owned Agricultural Land</option>
                            <option>Yes — Leased / Tribal / Municipal</option>
                            <option>No — Seeking Shared Hub Access</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-extrabold text-[#0F3D2E] mb-1.5">
                          Top Ecosystem Priorities (Select up to 3: {clubForm.priorities.length}/3)
                        </label>
                        <div className="space-y-2">
                          {[
                            'Practical Agri-Skills & Agronomy Training',
                            'Agribusiness Startup Incubation (Compliance & Funding)',
                            'Agro-Processing & Value-Addition Training',
                            'Agritech Tools, Irrigation & Digital Management',
                            'Commercial Off-Taker & Market Linkages'
                          ].map((priority) => {
                            const checked = clubForm.priorities.includes(priority);
                            return (
                              <label
                                key={priority}
                                className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer text-sm transition-all ${
                                  checked
                                    ? 'bg-[#7CE35B]/20 border-[#0F3D2E] font-bold text-[#0F3D2E]'
                                    : 'border-[#0F3D2E]/15 text-[#1E242B]'
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => togglePriority(priority)}
                                  className="accent-[#0F3D2E] w-4 h-4"
                                />
                                {priority}
                              </label>
                            );
                          })}
                        </div>
                      </div>

                      <label className="flex items-start gap-3 p-3.5 rounded-xl bg-[#F7F9F8] border border-[#0F3D2E]/15 cursor-pointer text-xs text-[#1E242B]/85 leading-relaxed">
                        <input
                          type="checkbox"
                          checked={clubForm.popiaConsent}
                          onChange={(e) =>
                            setClubForm({ ...clubForm, popiaConsent: e.target.checked })
                          }
                          className="accent-[#0F3D2E] mt-0.5 w-4 h-4 shrink-0"
                        />
                        <span>
                          I commit to the Agrydev Member Code of Commercial Excellence and consent to
                          Agrydev processing my details under POPIA for Farmers Club &amp; 2027
                          program onboarding.
                        </span>
                      </label>

                      <div className="pt-2 flex items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => setClubStep(1)}
                          className="px-4 py-3 rounded-xl border border-[#0F3D2E]/25 text-[#0F3D2E] font-bold text-sm hover:bg-[#F7F9F8] cursor-pointer"
                        >
                          ← Back
                        </button>
                        <button
                          type="submit"
                          style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                          className="px-6 py-3.5 rounded-xl bg-[#7CE35B] text-[#0F3D2E] font-extrabold text-sm shadow-md hover:brightness-95 transition-all inline-flex items-center gap-2 cursor-pointer"
                        >
                          Submit Application
                          <FileCheck2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 2: CORPORATE & ESD PARTNERSHIP BRIEFING MODAL                   */}
      {/* ===================================================================== */}
      {partnerModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm overflow-y-auto">
          <div className="relative w-full max-w-xl rounded-3xl bg-white shadow-2xl border border-[#0F3D2E]/15 overflow-hidden my-8">
            <div className="bg-[#0F3D2E] px-6 py-5 text-white flex items-center justify-between">
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-widest text-[#C86D44]">
                  Sandton Executive Desk • Nelson Mandela Square
                </span>
                <h3
                  style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                  className="text-xl font-extrabold text-white mt-0.5"
                >
                  Corporate &amp; ESD Partnership Briefing
                </h3>
              </div>
              <button
                onClick={() => setPartnerModalOpen(false)}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 sm:p-8 max-h-[82vh] overflow-y-auto">
              {partnerSubmittedRef ? (
                <div className="space-y-5">
                  <div className="rounded-2xl bg-[#F7F9F8] border-2 border-[#0F3D2E] p-6">
                    <div className="flex items-center justify-between pb-3 border-b border-[#0F3D2E]/10">
                      <span className="text-xs font-extrabold uppercase tracking-wider text-[#0F3D2E]">
                        Executive Briefing Confirmation
                      </span>
                      <span className="px-2.5 py-1 rounded-md bg-[#7CE35B] text-[#0F3D2E] text-xs font-extrabold">
                        {partnerSubmittedRef}
                      </span>
                    </div>
                    <div className="mt-4 space-y-2 text-sm">
                      <p>
                        <strong>Organization:</strong> {partnerForm.organization}
                      </p>
                      <p>
                        <strong>Executive Contact:</strong> {partnerForm.contactName}
                        {partnerForm.roleTitle ? ` (${partnerForm.roleTitle})` : ''}
                      </p>
                      <p>
                        <strong>Partnership Interest:</strong> {partnerForm.partnershipType}
                      </p>
                      <p>
                        <strong>Estimated Cohort / Scale:</strong> {partnerForm.cohortScale}
                      </p>
                      <p>
                        <strong>Preferred Format:</strong> {partnerForm.meetingFormat}
                      </p>
                    </div>
                  </div>
                  <p className="text-xs text-[#1E242B]/80 leading-relaxed">
                    Our Sandton Partnerships Desk (<strong>partners@agrydev.co.za</strong> |{' '}
                    <strong>+27 10 143 8540</strong>) will confirm your executive briefing slot
                    within 24 business hours.
                  </p>
                  <button
                    onClick={() => setPartnerModalOpen(false)}
                    className="w-full py-3.5 rounded-xl bg-[#0F3D2E] text-white font-bold text-sm hover:brightness-110 transition-all cursor-pointer"
                  >
                    Return to Agrydev Portal
                  </button>
                </div>
              ) : (
                <form onSubmit={handlePartnerSubmit} className="space-y-4">
                  {partnerError && (
                    <div className="p-3 rounded-xl bg-[#C86D44]/15 border border-[#C86D44] text-[#8E4322] text-xs font-semibold">
                      {partnerError}
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-extrabold text-[#0F3D2E] mb-1">
                      Organization / Institution Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Company, DFI, or Government Department"
                      value={partnerForm.organization}
                      onChange={(e) =>
                        setPartnerForm({ ...partnerForm, organization: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#0F3D2E]/20 text-sm focus:outline-none focus:border-[#0F3D2E]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-extrabold text-[#0F3D2E] mb-1">
                        Contact Person *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Full Name"
                        value={partnerForm.contactName}
                        onChange={(e) =>
                          setPartnerForm({ ...partnerForm, contactName: e.target.value })
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#0F3D2E]/20 text-sm focus:outline-none focus:border-[#0F3D2E]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-extrabold text-[#0F3D2E] mb-1">
                        Role / Title
                      </label>
                      <input
                        type="text"
                        placeholder="e.g., Head of ESD / Transformation"
                        value={partnerForm.roleTitle}
                        onChange={(e) =>
                          setPartnerForm({ ...partnerForm, roleTitle: e.target.value })
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#0F3D2E]/20 text-sm focus:outline-none focus:border-[#0F3D2E]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-extrabold text-[#0F3D2E] mb-1">
                        Corporate Email *
                      </label>
                      <input
                        type="email"
                        required
                        placeholder="name@company.co.za"
                        value={partnerForm.email}
                        onChange={(e) => setPartnerForm({ ...partnerForm, email: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#0F3D2E]/20 text-sm focus:outline-none focus:border-[#0F3D2E]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-extrabold text-[#0F3D2E] mb-1">
                        Direct Telephone
                      </label>
                      <input
                        type="tel"
                        placeholder="+27 11 000 0000"
                        value={partnerForm.phone}
                        onChange={(e) => setPartnerForm({ ...partnerForm, phone: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#0F3D2E]/20 text-sm focus:outline-none focus:border-[#0F3D2E]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-extrabold text-[#0F3D2E] mb-1">
                        Partnership Interest
                      </label>
                      <select
                        value={partnerForm.partnershipType}
                        onChange={(e) =>
                          setPartnerForm({ ...partnerForm, partnershipType: e.target.value })
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#0F3D2E]/20 text-sm bg-white focus:outline-none focus:border-[#0F3D2E]"
                      >
                        <option>ESD Cohort Sponsorship</option>
                        <option>Municipal Food Security</option>
                        <option>DFI Investment Pipeline</option>
                        <option>Summit Sponsorship</option>
                        <option>Youth Camp Cohort Sponsorship</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-extrabold text-[#0F3D2E] mb-1">
                        Estimated Cohort / Budget Scale
                      </label>
                      <select
                        value={partnerForm.cohortScale}
                        onChange={(e) =>
                          setPartnerForm({ ...partnerForm, cohortScale: e.target.value })
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#0F3D2E]/20 text-sm bg-white focus:outline-none focus:border-[#0F3D2E]"
                      >
                        <option>10 – 25 Youth / Emerging Growers</option>
                        <option>25 – 50 Youth / Emerging Growers</option>
                        <option>50 – 150+ Multi-Province Cohort</option>
                        <option>Summit Title / Deal Room Sponsorship</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-extrabold text-[#0F3D2E] mb-1">
                      Preferred Meeting Format
                    </label>
                    <select
                      value={partnerForm.meetingFormat}
                      onChange={(e) =>
                        setPartnerForm({ ...partnerForm, meetingFormat: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#0F3D2E]/20 text-sm bg-white focus:outline-none focus:border-[#0F3D2E]"
                    >
                      <option>West Tower, Nelson Mandela Square (Sandton HQ)</option>
                      <option>Executive Video Briefing (MS Teams / Zoom)</option>
                    </select>
                  </div>

                  <button
                    type="submit"
                    style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                    className="w-full py-3.5 rounded-xl bg-[#7CE35B] text-[#0F3D2E] font-extrabold text-sm shadow-md hover:brightness-95 transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    Confirm Executive Briefing Request
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}