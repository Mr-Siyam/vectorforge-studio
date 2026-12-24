import { DesignAsset } from '../types/studio';
import { runMicrostockAudit } from './microstockAudit';
import { extractSvgColors } from './svgColors';

const RADIAL_PROCESS_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" width="1600" height="900">
  <defs>
    <linearGradient id="bgGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#F1F5FA"/>
      <stop offset="100%" stop-color="#FFFFFF"/>
    </linearGradient>
    <linearGradient id="wedgeA" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#38BDF8"/>
      <stop offset="100%" stop-color="#1D9BF0"/>
    </linearGradient>
    <linearGradient id="wedgeB" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#1D75C6"/>
      <stop offset="100%" stop-color="#0E5AA7"/>
    </linearGradient>
    <linearGradient id="wedgeC" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#114685"/>
      <stop offset="100%" stop-color="#0B356A"/>
    </linearGradient>
    <linearGradient id="wedgeD" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0A2B56"/>
      <stop offset="100%" stop-color="#071E3D"/>
    </linearGradient>
  </defs>

  <g id="background">
    <rect x="0" y="0" width="1600" height="900" fill="url(#bgGrad)"/>
    <line x1="230" y1="140" x2="230" y2="760" stroke="#CBD5E1" stroke-width="2"/>
    <circle cx="230" cy="140" r="4" fill="#CBD5E1"/>
    <circle cx="230" cy="760" r="4" fill="#CBD5E1"/>
    <rect x="227" y="405" width="6" height="90" rx="3" fill="#0EA5E9"/>
    <path d="M 620 90 A 360 360 0 0 1 620 810" fill="none" stroke="#DBE4F0" stroke-width="2"/>
  </g>

  <g id="radial-wedges">
    <path d="M 595 95 A 355 355 0 0 1 846 199 L 700 345 A 150 150 0 0 0 595 300 Z" fill="url(#wedgeA)" stroke="#FFFFFF" stroke-width="5"/>
    <path d="M 852 205 A 355 355 0 0 1 950 446 L 745 446 A 150 150 0 0 0 704 351 Z" fill="url(#wedgeB)" stroke="#FFFFFF" stroke-width="5"/>
    <path d="M 950 454 A 355 355 0 0 1 852 695 L 704 549 A 150 150 0 0 0 745 454 Z" fill="url(#wedgeC)" stroke="#FFFFFF" stroke-width="5"/>
    <path d="M 846 701 A 355 355 0 0 1 595 805 L 595 600 A 150 150 0 0 0 700 555 Z" fill="url(#wedgeD)" stroke="#FFFFFF" stroke-width="5"/>
  </g>

  <g id="wedge-icons">
    <!-- Magnifier -->
    <circle cx="678" cy="212" r="20" fill="none" stroke="#FFFFFF" stroke-width="4"/>
    <line x1="693" y1="227" x2="710" y2="244" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round"/>
    <!-- Lightbulb -->
    <circle cx="808" cy="356" r="18" fill="none" stroke="#FFFFFF" stroke-width="4"/>
    <path d="M 800 374 L 816 374 M 802 382 L 814 382" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"/>
    <line x1="808" y1="326" x2="808" y2="332" stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round"/>
    <line x1="782" y1="356" x2="776" y2="356" stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round"/>
    <line x1="834" y1="356" x2="840" y2="356" stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round"/>
    <!-- Checklist -->
    <rect x="789" y="520" width="38" height="44" rx="5" fill="none" stroke="#FFFFFF" stroke-width="4"/>
    <line x1="798" y1="534" x2="818" y2="534" stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round"/>
    <line x1="798" y1="544" x2="818" y2="544" stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round"/>
    <line x1="798" y1="554" x2="812" y2="554" stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round"/>
    <!-- Growth Bars -->
    <rect x="658" y="676" width="10" height="24" rx="2" fill="#FFFFFF"/>
    <rect x="676" y="664" width="10" height="36" rx="2" fill="#FFFFFF"/>
    <rect x="694" y="650" width="10" height="50" rx="2" fill="#FFFFFF"/>
    <path d="M 656 664 L 678 648 L 698 636" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M 689 636 L 700 635 L 697 646" fill="none" stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
  </g>

  <g id="center-badge">
    <circle cx="595" cy="458" r="142" fill="#DCE4EE"/>
    <circle cx="595" cy="450" r="138" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="3"/>
    <circle cx="595" cy="450" r="122" fill="none" stroke="#EDF2F7" stroke-width="2"/>
    <text x="595" y="446" text-anchor="middle" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="40" font-weight="700" fill="#0B2D59">Heading</text>
    <line x1="560" y1="462" x2="630" y2="462" stroke="#38BDF8" stroke-width="3" stroke-linecap="round"/>
    <text x="595" y="492" text-anchor="middle" font-family="DM Sans, Arial, sans-serif" font-size="22" font-weight="500" fill="#64748B">Core Strategy</text>
  </g>

  <g id="connector-lines">
    <line x1="760" y1="150" x2="1082" y2="150" stroke="#94A3B8" stroke-width="2"/>
    <circle cx="760" cy="150" r="8" fill="#FFFFFF" stroke="#1D9BF0" stroke-width="3.5"/>
    <line x1="924" y1="340" x2="1082" y2="340" stroke="#94A3B8" stroke-width="2"/>
    <circle cx="924" cy="340" r="8" fill="#FFFFFF" stroke="#0E5AA7" stroke-width="3.5"/>
    <line x1="924" y1="560" x2="1082" y2="560" stroke="#94A3B8" stroke-width="2"/>
    <circle cx="924" cy="560" r="8" fill="#FFFFFF" stroke="#0B356A" stroke-width="3.5"/>
    <line x1="760" y1="750" x2="1082" y2="750" stroke="#94A3B8" stroke-width="2"/>
    <circle cx="760" cy="750" r="8" fill="#FFFFFF" stroke="#071E3D" stroke-width="3.5"/>
  </g>

  <g id="typography">
    <text x="176" y="450" text-anchor="middle" transform="rotate(-90 176 450)" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="40" font-weight="700" fill="#64748B" letter-spacing="1">Four-Section Process</text>

    <circle cx="1116" cy="150" r="26" fill="#1D9BF0"/>
    <text x="1116" y="159" text-anchor="middle" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="24" font-weight="700" fill="#FFFFFF">A</text>
    <text x="1166" y="138" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="28" font-weight="700" fill="#0B2D59">Research &amp; Discovery</text>
    <text x="1166" y="170" font-family="DM Sans, Arial, sans-serif" font-size="18" fill="#64748B">Gather market insights, analyze audience needs,</text>
    <text x="1166" y="194" font-family="DM Sans, Arial, sans-serif" font-size="18" fill="#64748B">and define clear project objectives early.</text>

    <circle cx="1116" cy="340" r="26" fill="#0E5AA7"/>
    <text x="1116" y="349" text-anchor="middle" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="24" font-weight="700" fill="#FFFFFF">B</text>
    <text x="1166" y="328" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="28" font-weight="700" fill="#0B2D59">Strategy &amp; Ideation</text>
    <text x="1166" y="360" font-family="DM Sans, Arial, sans-serif" font-size="18" fill="#64748B">Develop structured concepts and align key</text>
    <text x="1166" y="384" font-family="DM Sans, Arial, sans-serif" font-size="18" fill="#64748B">business priorities into a cohesive roadmap.</text>

    <circle cx="1116" cy="560" r="26" fill="#0B356A"/>
    <text x="1116" y="569" text-anchor="middle" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="24" font-weight="700" fill="#FFFFFF">C</text>
    <text x="1166" y="548" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="28" font-weight="700" fill="#0B2D59">Planning &amp; Execution</text>
    <text x="1166" y="580" font-family="DM Sans, Arial, sans-serif" font-size="18" fill="#64748B">Organize action items, assign team roles,</text>
    <text x="1166" y="604" font-family="DM Sans, Arial, sans-serif" font-size="18" fill="#64748B">and track delivery milestones on schedule.</text>

    <circle cx="1116" cy="750" r="26" fill="#071E3D"/>
    <text x="1116" y="759" text-anchor="middle" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="24" font-weight="700" fill="#FFFFFF">D</text>
    <text x="1166" y="738" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="28" font-weight="700" fill="#0B2D59">Growth &amp; Performance</text>
    <text x="1166" y="770" font-family="DM Sans, Arial, sans-serif" font-size="18" fill="#64748B">Measure outcomes with key metrics, optimize</text>
    <text x="1166" y="794" font-family="DM Sans, Arial, sans-serif" font-size="18" fill="#64748B">workflows, and scale long-term value.</text>
  </g>
</svg>`;

const GEOMETRIC_TILES_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 1200" width="1200" height="1200">
  <defs>
    <linearGradient id="gEmerald" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#10B981"/>
      <stop offset="100%" stop-color="#0F766E"/>
    </linearGradient>
    <linearGradient id="gLime" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#BEF264"/>
      <stop offset="100%" stop-color="#10B981"/>
    </linearGradient>
    <linearGradient id="gNavy" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0F766E"/>
      <stop offset="100%" stop-color="#16324F"/>
    </linearGradient>
    <linearGradient id="gTeal" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#2DD4BF"/>
      <stop offset="100%" stop-color="#047857"/>
    </linearGradient>
  </defs>

  <g id="background">
    <rect x="0" y="0" width="1200" height="1200" fill="#FFFFFF"/>
  </g>

  <g id="tile-row-1">
    <!-- Quarter arc tile -->
    <path d="M 80 80 H 320 A 240 240 0 0 1 80 320 Z" fill="url(#gEmerald)"/>
    <circle cx="150" cy="150" r="36" fill="#BEF264"/>
    <!-- Concentric half circle -->
    <path d="M 380 280 A 110 110 0 0 1 600 280 Z" fill="url(#gTeal)"/>
    <path d="M 412 280 A 78 78 0 0 1 568 280 Z" fill="none" stroke="#FFFFFF" stroke-width="8"/>
    <path d="M 444 280 A 46 46 0 0 1 536 280 Z" fill="#16324F"/>
    <!-- Stadium capsule -->
    <rect x="650" y="100" width="440" height="180" rx="90" fill="url(#gNavy)"/>
    <rect x="692" y="142" width="356" height="96" rx="48" fill="none" stroke="#BEF264" stroke-width="10"/>
    <rect x="740" y="166" width="260" height="48" rx="24" fill="url(#gLime)"/>
  </g>

  <g id="tile-row-2">
    <!-- Vertical pill -->
    <rect x="80" y="370" width="180" height="420" rx="90" fill="url(#gNavy)"/>
    <circle cx="170" cy="460" r="52" fill="#2DD4BF"/>
    <path d="M 110 610 Q 140 580 170 610 T 230 610" fill="none" stroke="#FFFFFF" stroke-width="8" stroke-linecap="round"/>
    <path d="M 110 650 Q 140 620 170 650 T 230 650" fill="none" stroke="#BEF264" stroke-width="8" stroke-linecap="round"/>
    <path d="M 110 690 Q 140 660 170 690 T 230 690" fill="none" stroke="#10B981" stroke-width="8" stroke-linecap="round"/>

    <!-- Target circle -->
    <circle cx="445" cy="480" r="115" fill="url(#gLime)"/>
    <circle cx="445" cy="480" r="78" fill="#0F766E"/>
    <circle cx="445" cy="480" r="42" fill="#16324F"/>
    <circle cx="445" cy="480" r="18" fill="#BEF264"/>

    <!-- Dot grid quadrant -->
    <path d="M 620 360 H 830 A 210 210 0 0 1 620 570 Z" fill="url(#gEmerald)"/>
    <circle cx="660" cy="400" r="10" fill="#D9F99D"/>
    <circle cx="700" cy="400" r="10" fill="#D9F99D"/>
    <circle cx="740" cy="400" r="10" fill="#D9F99D"/>
    <circle cx="660" cy="440" r="10" fill="#D9F99D"/>
    <circle cx="700" cy="440" r="10" fill="#D9F99D"/>
    <circle cx="740" cy="440" r="10" fill="#D9F99D"/>
    <circle cx="660" cy="480" r="10" fill="#D9F99D"/>
    <circle cx="700" cy="480" r="10" fill="#D9F99D"/>

    <!-- Split orb -->
    <circle cx="995" cy="485" r="115" fill="url(#gTeal)"/>
    <path d="M 995 370 A 115 115 0 0 1 995 600 Z" fill="#16324F"/>
    <circle cx="995" cy="485" r="42" fill="#BEF264"/>
  </g>

  <g id="tile-row-3">
    <!-- Concentric arch tile -->
    <path d="M 330 850 A 200 200 0 0 1 530 650 V 850 Z" fill="url(#gNavy)"/>
    <path d="M 375 850 A 155 155 0 0 1 530 695" fill="none" stroke="#2DD4BF" stroke-width="10"/>
    <path d="M 415 850 A 115 115 0 0 1 530 735" fill="none" stroke="#BEF264" stroke-width="10"/>
    <path d="M 455 850 A 75 75 0 0 1 530 775" fill="none" stroke="#FFFFFF" stroke-width="10"/>

    <!-- Central capsule horizontal -->
    <rect x="610" y="640" width="480" height="190" rx="95" fill="url(#gLime)"/>
    <rect x="655" y="685" width="390" height="100" rx="50" fill="#047857"/>
    <rect x="705" y="712" width="290" height="46" rx="23" fill="#D9F99D"/>
  </g>

  <g id="tile-row-4">
    <!-- Bottom wave circle -->
    <circle cx="195" cy="995" r="115" fill="url(#gTeal)"/>
    <path d="M 110 995 Q 152 945 195 995 T 280 995" fill="none" stroke="#16324F" stroke-width="14" stroke-linecap="round"/>
    <path d="M 120 1035 Q 158 995 195 1035 T 270 1035" fill="none" stroke="#FFFFFF" stroke-width="10" stroke-linecap="round"/>

    <!-- Bottom arch pill -->
    <rect x="370" y="905" width="320" height="185" rx="92" fill="url(#gEmerald)"/>
    <circle cx="462" cy="997" r="56" fill="#16324F"/>
    <circle cx="598" cy="997" r="56" fill="#BEF264"/>
    <circle cx="598" cy="997" r="24" fill="#0F766E"/>

    <!-- Bottom square rounded badge -->
    <rect x="745" y="905" width="175" height="185" rx="34" fill="url(#gNavy)"/>
    <circle cx="832" cy="997" r="56" fill="#2DD4BF"/>
    <path d="M 832 941 A 56 56 0 0 1 888 997 H 832 Z" fill="#BEF264"/>

    <!-- Final leaf arc -->
    <path d="M 965 1090 A 135 135 0 0 1 1100 955 V 1090 Z" fill="url(#gLime)"/>
    <circle cx="1045" cy="1035" r="28" fill="#16324F"/>
  </g>
</svg>`;

const INFOGRAPHIC_YELLOW_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" width="1600" height="900">
  <g id="background">
    <rect x="0" y="0" width="1600" height="900" fill="#FFFFFF"/>
  </g>

  <g id="accent-circles">
    <circle cx="235" cy="360" r="148" fill="#FDE000"/>
    <circle cx="565" cy="360" r="148" fill="#FDE000"/>
    <circle cx="895" cy="360" r="148" fill="#FDE000"/>
    <circle cx="1225" cy="360" r="148" fill="#FDE000"/>
    <circle cx="1478" cy="445" r="88" fill="none" stroke="#FDE000" stroke-width="18"/>
    <path d="M 1442 446 L 1468 472 L 1516 420" fill="none" stroke="#FDE000" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/>
  </g>

  <g id="speech-frames">
    <!-- Frame 01 -->
    <path d="M 155 245 H 355 Q 385 245 385 275 V 570 Q 385 600 355 600 H 295 L 265 655 L 235 600 H 155 Q 125 600 125 570 V 275 Q 125 245 155 245 Z" fill="none" stroke="#18181B" stroke-width="5" stroke-linejoin="round"/>
    <!-- Frame 02 -->
    <path d="M 485 245 H 685 Q 715 245 715 275 V 570 Q 715 600 685 600 H 625 L 595 655 L 565 600 H 485 Q 455 600 455 570 V 275 Q 455 245 485 245 Z" fill="none" stroke="#18181B" stroke-width="5" stroke-linejoin="round"/>
    <!-- Frame 03 -->
    <path d="M 815 245 H 1015 Q 1045 245 1045 275 V 570 Q 1045 600 1015 600 H 955 L 925 655 L 895 600 H 815 Q 785 600 785 570 V 275 Q 785 245 815 245 Z" fill="none" stroke="#18181B" stroke-width="5" stroke-linejoin="round"/>
    <!-- Frame 04 -->
    <path d="M 1145 245 H 1345 Q 1375 245 1375 275 V 570 Q 1375 600 1345 600 H 1285 L 1255 655 L 1225 600 H 1145 Q 1115 600 1115 570 V 275 Q 1115 245 1145 245 Z" fill="none" stroke="#18181B" stroke-width="5" stroke-linejoin="round"/>
  </g>

  <g id="connectors">
    <line x1="65" y1="395" x2="125" y2="395" stroke="#18181B" stroke-width="4" stroke-linecap="round"/>
    <line x1="385" y1="395" x2="455" y2="395" stroke="#18181B" stroke-width="4" stroke-linecap="round"/>
    <line x1="715" y1="395" x2="785" y2="395" stroke="#18181B" stroke-width="4" stroke-linecap="round"/>
    <line x1="1045" y1="395" x2="1115" y2="395" stroke="#18181B" stroke-width="4" stroke-linecap="round"/>
    <line x1="1375" y1="395" x2="1405" y2="395" stroke="#18181B" stroke-width="4" stroke-linecap="round"/>

    <line x1="168" y1="435" x2="365" y2="435" stroke="#18181B" stroke-width="4"/>
    <path d="M 353 423 L 368 435 L 353 447" fill="none" stroke="#18181B" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
    <line x1="498" y1="435" x2="695" y2="435" stroke="#18181B" stroke-width="4"/>
    <path d="M 683 423 L 698 435 L 683 447" fill="none" stroke="#18181B" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
    <line x1="828" y1="435" x2="1025" y2="435" stroke="#18181B" stroke-width="4"/>
    <path d="M 1013 423 L 1028 435 L 1013 447" fill="none" stroke="#18181B" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
    <line x1="1158" y1="435" x2="1355" y2="435" stroke="#18181B" stroke-width="4"/>
    <path d="M 1343 423 L 1358 435 L 1343 447" fill="none" stroke="#18181B" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>

    <circle cx="408" cy="312" r="9" fill="#FFFFFF" stroke="#18181B" stroke-width="3.5"/>
    <circle cx="738" cy="312" r="9" fill="#FFFFFF" stroke="#18181B" stroke-width="3.5"/>
    <circle cx="1068" cy="312" r="9" fill="#FFFFFF" stroke="#18181B" stroke-width="3.5"/>
    <circle cx="1398" cy="312" r="9" fill="#FFFFFF" stroke="#18181B" stroke-width="3.5"/>
  </g>

  <g id="icons">
    <!-- Step 1 icon: Research bars -->
    <rect x="176" y="318" width="54" height="68" rx="6" fill="none" stroke="#18181B" stroke-width="5"/>
    <rect x="188" y="352" width="7" height="22" fill="#18181B"/>
    <rect x="200" y="340" width="7" height="34" fill="#18181B"/>
    <rect x="212" y="346" width="7" height="28" fill="#18181B"/>
    <circle cx="226" cy="376" r="14" fill="#FDE000" stroke="#18181B" stroke-width="4"/>
    <line x1="236" y1="386" x2="246" y2="396" stroke="#18181B" stroke-width="5" stroke-linecap="round"/>

    <!-- Step 2 icon: Message insights -->
    <rect x="502" y="328" width="74" height="52" rx="8" fill="none" stroke="#18181B" stroke-width="5"/>
    <path d="M 522 380 L 522 396 L 542 380" fill="none" stroke="#18181B" stroke-width="5" stroke-linejoin="round"/>
    <rect x="518" y="348" width="12" height="14" rx="2" fill="#18181B"/>
    <rect x="536" y="342" width="12" height="20" rx="2" fill="#18181B"/>

    <!-- Step 3 icon: Process gear -->
    <circle cx="868" cy="358" r="28" fill="none" stroke="#18181B" stroke-width="5" stroke-dasharray="12 8"/>
    <circle cx="868" cy="358" r="15" fill="none" stroke="#18181B" stroke-width="5"/>
    <path d="M 861 358 L 866 364 L 876 352" fill="none" stroke="#18181B" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>

    <!-- Step 4 icon: Target -->
    <circle cx="1196" cy="358" r="34" fill="none" stroke="#18181B" stroke-width="4.5" stroke-dasharray="6 5"/>
    <circle cx="1196" cy="358" r="22" fill="none" stroke="#18181B" stroke-width="4.5"/>
    <circle cx="1196" cy="358" r="8" fill="#18181B"/>
    <line x1="1196" y1="358" x2="1228" y2="326" stroke="#18181B" stroke-width="4.5" stroke-linecap="round"/>
  </g>

  <g id="typography">
    <text x="364" y="322" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="20" font-weight="700" fill="#18181B">01</text>
    <text x="262" y="356" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="19" font-weight="700" fill="#18181B">DATA</text>
    <text x="262" y="380" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="18" font-weight="700" fill="#18181B">RESEARCH</text>
    <text x="160" y="486" font-family="DM Sans, Arial, sans-serif" font-size="13.5" fill="#3F3F46">Analyze market trends and key</text>
    <text x="160" y="508" font-family="DM Sans, Arial, sans-serif" font-size="13.5" fill="#3F3F46">data insights to identify new</text>
    <text x="160" y="530" font-family="DM Sans, Arial, sans-serif" font-size="13.5" fill="#3F3F46">opportunities for growth.</text>

    <text x="694" y="322" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="20" font-weight="700" fill="#18181B">02</text>
    <text x="592" y="356" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="19" font-weight="700" fill="#18181B">MARKET</text>
    <text x="592" y="380" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="18" font-weight="700" fill="#18181B">INSIGHTS</text>
    <text x="490" y="486" font-family="DM Sans, Arial, sans-serif" font-size="13.5" fill="#3F3F46">Present clear visual findings</text>
    <text x="490" y="508" font-family="DM Sans, Arial, sans-serif" font-size="13.5" fill="#3F3F46">and audience signals to guide</text>
    <text x="490" y="530" font-family="DM Sans, Arial, sans-serif" font-size="13.5" fill="#3F3F46">every strategic decision.</text>

    <text x="1024" y="322" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="20" font-weight="700" fill="#18181B">03</text>
    <text x="922" y="356" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="19" font-weight="700" fill="#18181B">SMART</text>
    <text x="922" y="380" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="18" font-weight="700" fill="#18181B">PROCESS</text>
    <text x="820" y="486" font-family="DM Sans, Arial, sans-serif" font-size="13.5" fill="#3F3F46">Optimize core workflows with</text>
    <text x="820" y="508" font-family="DM Sans, Arial, sans-serif" font-size="13.5" fill="#3F3F46">structured execution and verify</text>
    <text x="820" y="530" font-family="DM Sans, Arial, sans-serif" font-size="13.5" fill="#3F3F46">quality at each milestone.</text>

    <text x="1354" y="322" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="20" font-weight="700" fill="#18181B">04</text>
    <text x="1252" y="356" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="19" font-weight="700" fill="#18181B">FINAL</text>
    <text x="1252" y="380" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="18" font-weight="700" fill="#18181B">TARGET</text>
    <text x="1150" y="486" font-family="DM Sans, Arial, sans-serif" font-size="13.5" fill="#3F3F46">Focus team efforts on clear</text>
    <text x="1150" y="508" font-family="DM Sans, Arial, sans-serif" font-size="13.5" fill="#3F3F46">measurable outcomes and hit</text>
    <text x="1150" y="530" font-family="DM Sans, Arial, sans-serif" font-size="13.5" fill="#3F3F46">launch targets on schedule.</text>
  </g>
</svg>`;

export function createSeedAssets(): DesignAsset[] {
  const now = Date.now();

  return [
    {
      id: 'seed-radial-process',
      name: 'Four-Section Radial Process',
      prompt:
        'Clean corporate infographic on soft slate background. Center has a crisp white circular badge reading "Heading" and "Core Strategy". Radiating to the right are four stacked wedge segments in graded shades of sky blue to deep navy with minimalist white outline icons and A/B/C/D callout leader lines.',
      engine: 'gemini-svg',
      layoutRule: 'radial-diagram',
      aspectRatio: '16:9',
      stockStandard: 'Freepik',
      width: 3840,
      height: 2160,
      svg: RADIAL_PROCESS_SVG,
      palette: extractSvgColors(RADIAL_PROCESS_SVG, 10),
      audit: runMicrostockAudit(RADIAL_PROCESS_SVG, 3840, 2160, 'Freepik'),
      qaFixed: true,
      qaSummary: 'Aligned connector anchor dots and checked wedge spacing for clear legibility.',
      qaIssues: [],
      seo: {
        title: 'Four Step Radial Business Process Infographic Vector Diagram',
        description:
          'Clean modern blue radial process infographic template with four numbered strategy stages A to D, vector icons, and editable layout for presentations and reports.',
        category: 'Infographics',
        keywords: [
          'infographic',
          'process diagram',
          'radial chart',
          'four steps',
          'business strategy',
          'workflow template',
          'blue vector',
          'corporate presentation',
          'roadmap',
          'planning',
          'discovery',
          'execution',
          'growth chart',
          'semicircle diagram',
          'minimalist infographic',
          'flat vector',
          'eps 10',
          'editable layers',
        ],
      },
      createdAt: now - 1000 * 60 * 12,
      isSeed: true,
      variations: [
        { id: 'v1', label: '01', svg: RADIAL_PROCESS_SVG, createdAt: now - 1000 * 60 * 12 },
      ],
    },
    {
      id: 'seed-geometric-tiles',
      name: 'Modular Emerald Geometric Tiles',
      prompt:
        'Seamless abstract geometric composition built from rounded capsules, concentric quarter arcs, sine waves, and dot matrices in emerald #10B981, teal #0F766E, lime #BEF264, and midnight #16324F on clean white.',
      engine: 'gemini-svg',
      layoutRule: 'seamless-tiles',
      aspectRatio: '1:1',
      stockStandard: 'Adobe',
      width: 3600,
      height: 3600,
      svg: GEOMETRIC_TILES_SVG,
      palette: extractSvgColors(GEOMETRIC_TILES_SVG, 10),
      audit: runMicrostockAudit(GEOMETRIC_TILES_SVG, 3600, 3600, 'Adobe'),
      qaFixed: true,
      qaSummary: 'Verified equal tile margins, balanced color harmony, and zero overlapping primitives.',
      qaIssues: [],
      seo: {
        title: 'Abstract Emerald Green Geometric Tile Pattern Vector',
        description:
          'Modern modular geometric pattern featuring rounded capsules, arcs, wave stripes, and dot grids in fresh emerald, lime, and deep teal gradients.',
        category: 'Abstract',
        keywords: [
          'geometric pattern',
          'abstract vector',
          'green background',
          'emerald teal',
          'modular tiles',
          'bauhaus style',
          'minimalist shapes',
          'wave lines',
          'dot matrix',
          'eco design',
          'sustainability visual',
          'square composition',
          'modern poster',
          'seamless art',
          'clean vector',
        ],
      },
      createdAt: now - 1000 * 60 * 48,
      isSeed: true,
      variations: [
        { id: 'v1', label: '01', svg: GEOMETRIC_TILES_SVG, createdAt: now - 1000 * 60 * 48 },
      ],
    },
    {
      id: 'seed-yellow-infographic',
      name: 'Four-Step Yellow Workflow Timeline',
      prompt:
        'Minimalist 4-step horizontal business workflow infographic using bright yellow circular backdrops, crisp black outline speech-bubble frames, thin line icons, directional arrows, and checkmark finish symbol.',
      engine: 'gemini-svg',
      layoutRule: 'infographic-4step',
      aspectRatio: '16:9',
      stockStandard: 'Shutter',
      width: 3840,
      height: 2160,
      svg: INFOGRAPHIC_YELLOW_SVG,
      palette: extractSvgColors(INFOGRAPHIC_YELLOW_SVG, 10),
      audit: runMicrostockAudit(INFOGRAPHIC_YELLOW_SVG, 3840, 2160, 'Shutter'),
      qaFixed: true,
      qaSummary: 'Replaced placeholder labels with structured business copy and confirmed clean stroke alignment.',
      qaIssues: [],
      seo: {
        title: 'Four Step Yellow Business Workflow Infographic Vector',
        description:
          'High-contrast yellow and charcoal line-art infographic showing four sequential stages: Data Research, Market Insights, Smart Process, and Final Target.',
        category: 'Business',
        keywords: [
          'timeline infographic',
          'yellow vector',
          'line art icons',
          'four steps',
          'business process',
          'data research',
          'market insights',
          'smart workflow',
          'speech bubble',
          'checkmark goal',
          'slide template',
          'startup pitch',
          'minimalist diagram',
          'clean vector',
        ],
      },
      createdAt: now - 1000 * 60 * 95,
      isSeed: true,
      variations: [
        { id: 'v1', label: '01', svg: INFOGRAPHIC_YELLOW_SVG, createdAt: now - 1000 * 60 * 95 },
      ],
    },
  ];
}
