// hikland-logo.js — Reemplaza cada logo-hikland.png por el SVG animado con máscara alfa real
// y ángulos alineados/perpendiculares exactos a cada letra del logotipo (960x269).
(function () {
  let uid = 0;

  function buildLogoMarkup(src, maskId) {
    return `
      <defs>
        <mask id="${maskId}" maskUnits="userSpaceOnUse" x="0" y="0" width="960" height="269" style="mask-type:alpha">
          <image href="${src}" x="0" y="0" width="960" height="269" preserveAspectRatio="none"/>
        </mask>
      </defs>
      <image href="${src}" x="0" y="0" width="960" height="269" preserveAspectRatio="none"/>
      <g class="hk-ornaments" mask="url(#${maskId})">
        <!-- H (astas inclinadas +13.1° respecto a la vertical; líneas alineadas y perpendiculares) -->
        <g transform="rotate(13.1 64 140)">
          <g class="hk-greek">
            <path class="hk-spiral" pathLength="100" d="M52 52 H76 M52 72 H76 M52 92 H76 M52 162 H76 M52 182 H76 M52 202 H76"/>
            <path class="hk-trace warm" pathLength="100" d="M64 46 V222"/>
          </g>
        </g>
        <g transform="rotate(13.1 151 140)">
          <g class="hk-greek">
            <path class="hk-spiral delay" pathLength="100" d="M139 58 H163 M139 78 H163 M139 156 H163 M139 176 H163 M139 196 H163"/>
            <path class="hk-trace alt" pathLength="100" d="M151 44 V226"/>
          </g>
        </g>
        <!-- H travesaño perpendicular -->
        <g transform="rotate(-11.5 114 134)">
          <path class="hk-trace" pathLength="100" d="M36 134 H188"/>
        </g>

        <!-- I (inclinación +10.8°) -->
        <g transform="rotate(10.8 216 140)">
          <g class="hk-greek">
            <path class="hk-snake" pathLength="100" d="M204 54 H228 M204 82 H228 M204 110 H228 M204 138 H228 M204 166 H228 M204 194 H228"/>
            <path class="hk-trace alt" pathLength="100" d="M216 42 V222"/>
          </g>
        </g>

        <!-- K (asta inclinada +14.9° y brazos diagonales) -->
        <g transform="rotate(14.9 282 140)">
          <g class="hk-greek">
            <path class="hk-snake second" pathLength="100" d="M268 62 H296 M268 88 H296 M268 114 H296 M268 140 H296 M268 166 H296 M268 192 H296"/>
            <path class="hk-trace warm" pathLength="100" d="M282 40 V228"/>
          </g>
        </g>
        <g transform="rotate(42 346 98)">
          <path class="hk-trace warm" pathLength="100" d="M300 98 H392"/>
        </g>
        <g transform="rotate(-48 346 184)">
          <path class="hk-trace" pathLength="100" d="M300 184 H392"/>
        </g>

        <!-- L (inclinación +13.6° + base horizontal) -->
        <g transform="rotate(13.6 416 140)">
          <g class="hk-greek">
            <path class="hk-spiral" pathLength="100" d="M402 58 H430 M402 86 H430 M402 114 H430 M402 142 H430 M402 170 H430"/>
            <path class="hk-trace" pathLength="100" d="M416 42 V216"/>
          </g>
        </g>
        <g transform="rotate(-6 446 212)">
          <path class="hk-trace" pathLength="100" d="M398 212 H502"/>
        </g>

        <!-- A (pierna izquierda +32.7°, pierna derecha +2°) -->
        <g transform="rotate(32.7 562 140)">
          <g class="hk-greek">
            <path class="hk-snake" pathLength="100" d="M546 66 H578 M546 94 H578 M546 122 H578 M546 150 H578 M546 178 H578"/>
            <path class="hk-trace warm" pathLength="100" d="M562 46 V228"/>
          </g>
        </g>
        <g transform="rotate(-8 618 140)">
          <g class="hk-greek">
            <path class="hk-spiral delay" pathLength="100" d="M604 68 H632 M604 96 H632 M604 124 H632 M604 152 H632 M604 180 H632"/>
            <path class="hk-trace warm" pathLength="100" d="M618 46 V232"/>
          </g>
        </g>

        <!-- N (asta izq +18.8°, diagonal +34°, asta der +16.5°) -->
        <g transform="rotate(18.8 684 140)">
          <g class="hk-greek">
            <path class="hk-snake second" pathLength="100" d="M668 62 H700 M668 90 H700 M668 118 H700 M668 146 H700 M668 174 H700"/>
            <path class="hk-trace alt" pathLength="100" d="M684 44 V228"/>
          </g>
        </g>
        <g transform="rotate(16.5 768 140)">
          <g class="hk-greek">
            <path class="hk-spiral" pathLength="100" d="M752 62 H784 M752 90 H784 M752 118 H784 M752 146 H784 M752 174 H784"/>
            <path class="hk-trace warm" pathLength="100" d="M768 44 V228"/>
          </g>
        </g>

        <!-- D (asta izq +14° + arco derecho) -->
        <g transform="rotate(14 830 140)">
          <g class="hk-greek">
            <path class="hk-snake" pathLength="100" d="M816 62 H844 M816 90 H844 M816 118 H844 M816 146 H844 M816 174 H844"/>
            <path class="hk-trace" pathLength="100" d="M830 46 V220"/>
          </g>
        </g>
        <path class="hk-trace warm" pathLength="100" d="M824 58 C924 44 958 98 938 158 C922 204 868 232 802 222"/>
      </g>
    `;
  }

  function upgradeLogos() {
    const imgs = document.querySelectorAll('img[src*="logo-hikland.png"]');
    imgs.forEach((img) => {
      if (img.dataset.hkUpgraded) return;
      img.dataset.hkUpgraded = '1';
      uid += 1;
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 960 269');
      svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      svg.setAttribute('role', 'img');
      svg.setAttribute('aria-label', img.getAttribute('alt') || 'HIKLAND');
      svg.setAttribute('width', img.getAttribute('width') || '960');
      svg.setAttribute('height', img.getAttribute('height') || '269');
      svg.setAttribute('class', (img.className ? img.className + ' ' : '') + 'hk-live-logo');
      svg.innerHTML = buildLogoMarkup(img.getAttribute('src') || './portada/logo-hikland.png', 'hkLogoMask_' + uid);
      img.replaceWith(svg);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', upgradeLogos);
  } else {
    upgradeLogos();
  }
})();
