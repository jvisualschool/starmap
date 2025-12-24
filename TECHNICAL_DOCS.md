# STARMAP 기술 문서

## 📋 목차
1. [프로젝트 개요](#프로젝트-개요)
2. [기술 스택](#기술-스택)
3. [아키텍처](#아키텍처)
4. [구현 방법](#구현-방법)
5. [핵심 기능 상세](#핵심-기능-상세)
6. [데이터 구조](#데이터-구조)
7. [성능 최적화](#성능-최적화)
8. [향후 개선 방향](#향후-개선-방향)

---

## 프로젝트 개요

**STARMAP**은 위치와 시간 기반의 실시간 3D 별자리 지도 웹 애플리케이션입니다. 사용자의 현재 위치와 시간을 기반으로 정확한 별자리 위치를 계산하고, Three.js를 활용하여 인터랙티브한 3D 시각화를 제공합니다.

### 주요 특징
- ✨ 140개 이상의 실제 별 데이터 렌더링
- 🌟 주요 별자리 연결선 및 한글 이름 표시
- 🕐 시간 흐름 애니메이션 (1x ~ 10,000x)
- 📍 위치 기반 정확한 별자리 표시
- 🔍 줌 인/아웃 기능 (버튼 및 마우스 휠)
- 🎨 프리미엄 글래스모피즘 UI
- 🖼️ 별자리 이미지 오버레이

---

## 기술 스택

### 프론트엔드
- **Three.js r128**: 3D 그래픽 렌더링 엔진
- **Vanilla JavaScript (ES6+)**: 프레임워크 없이 순수 JavaScript 사용
- **HTML5 / CSS3**: 마크업 및 스타일링
- **Custom GLSL Shaders**: 별 효과 및 은하수 배경 렌더링

### 외부 라이브러리
- **Lucide Icons**: 아이콘 시스템
- **Google Fonts**: Inter, Space Grotesk 폰트

### 개발 환경
- **Python HTTP Server**: 로컬 개발 서버
- **WebGL**: 하드웨어 가속 3D 렌더링

---

## 아키텍처

### 파일 구조
```
STARMAP/
├── index.html          # 메인 HTML 구조
├── styles.css          # 글래스모피즘 스타일
├── astronomy.js        # 천문학 계산 모듈
├── constellations.js   # 별자리 데이터
├── starmap.js          # Three.js 메인 앱
├── star-data.json      # 140개 별 카탈로그
├── images/             # 별자리 이미지
│   ├── ursa_major.jpeg
│   ├── orion.jpeg
│   ├── cassiopeia.jpeg
│   ├── cygnus.jpeg
│   └── leo.jpeg
└── README.md           # 사용 가이드
```

### 모듈 구조

#### 1. **StarMap 클래스** (`starmap.js`)
메인 애플리케이션 클래스로 Three.js 씬 관리 및 렌더링을 담당합니다.

**주요 속성:**
- `scene`: Three.js 씬 객체
- `camera`: PerspectiveCamera (FOV 75도)
- `renderer`: WebGLRenderer
- `stars`: Points 객체 (별 파티클 시스템)
- `constellationLines`: Group 객체 (별자리 선 및 이미지)
- `userLocation`: 사용자 위치 정보 (위도, 경도)
- `currentTime`: 현재 시뮬레이션 시간
- `timeSpeed`: 시간 가속 배율 (1x ~ 10,000x)

**주요 메서드:**
- `init()`: 씬 초기화
- `loadStars()`: 별 데이터 로드 및 렌더링
- `loadConstellations()`: 별자리 선 및 이미지 로드
- `updateStarRotation()`: 시간/위치 기반 별 회전 계산
- `animate()`: 애니메이션 루프

#### 2. **AstronomyCalculator 클래스** (`astronomy.js`)
천문학적 계산을 수행하는 유틸리티 클래스입니다.

**주요 메서드:**
- `getJulianDate(date)`: 율리우스 날짜 계산
- `getGreenwichMeanSiderealTime(date)`: 그리니치 항성시 계산
- `getLocalSiderealTime(longitude, date)`: 지방 항성시 계산
- `equatorialToCartesian(ra, dec, radius)`: 적도 좌표 → 3D 카르테시안 변환
- `magnitudeToSize(magnitude)`: 겉보기 등급 → 별 크기 변환
- `colorIndexToRGB(colorIndex)`: B-V 색상 지수 → RGB 변환
- `horizontalToEquatorial(altitude, azimuth, latitude, lst)`: 고도-방위각 → 적도 좌표 변환

#### 3. **별자리 데이터** (`constellations.js`)
별자리 연결선, 이름, 설명, 이미지 경로를 포함한 데이터 객체입니다.

---

## 구현 방법

### 1. 별 렌더링 시스템

#### 별 데이터 로드
```javascript
async loadStars() {
    const response = await fetch('star-data.json');
    const starData = await response.json();
    
    // BufferGeometry를 사용한 파티클 시스템
    const geometry = new THREE.BufferGeometry();
    const positions = [];
    const colors = [];
    const sizes = [];
    
    starData.forEach(star => {
        // 적도 좌표를 3D 카르테시안 좌표로 변환
        const pos = AstronomyCalculator.equatorialToCartesian(
            star.ra, star.dec, 1000
        );
        positions.push(pos.x, pos.y, pos.z);
        
        // B-V 색상 지수로 별 색상 계산
        const colorStr = AstronomyCalculator.colorIndexToRGB(star.bv || 0);
        const color = new THREE.Color(colorStr);
        colors.push(color.r, color.g, color.b);
        
        // 겉보기 등급으로 별 크기 계산
        const size = AstronomyCalculator.magnitudeToSize(star.mag);
        sizes.push(size);
    });
    
    // BufferAttribute 설정
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setAttribute('size', new THREE.Float32BufferAttribute(sizes, 1));
}
```

#### 별 렌더링 최적화
- **Points 시스템**: 개별 메시 대신 단일 Points 객체 사용
- **BufferGeometry**: GPU에서 직접 처리 가능한 버퍼 데이터 사용
- **sizeAttenuation: false**: 거리에 관계없이 동일한 크기로 표시
- **원형 텍스처**: Canvas로 생성한 그라디언트 원형 텍스처 사용

### 2. 시간 기반 별 회전

#### 항성시 계산
```javascript
updateStarRotation() {
    // 지방 항성시 계산 (LST)
    const lst = AstronomyCalculator.getLocalSiderealTime(
        this.userLocation.longitude,
        this.currentTime
    );
    
    // 항성시에 따라 천구 회전 (Y축 회전)
    const rotation = (lst * Math.PI) / 180;
    this.stars.rotation.y = rotation;
    
    // 위도에 따라 천구 기울이기 (X축 회전)
    const latRotation = ((90 - this.userLocation.latitude) * Math.PI) / 180;
    this.stars.rotation.x = latRotation;
}
```

#### 시간 가속 시스템
```javascript
updateTime() {
    if (!this.isAnimating) return;
    
    // timeSpeed에 따라 시간 증가
    const increment = this.timeSpeed * 60; // 60초 단위
    this.currentTime = new Date(this.currentTime.getTime() + increment);
    
    this.updateStarRotation();
}
```

### 3. 별자리 연결선 렌더링

```javascript
constellation.lines.forEach(line => {
    const [[ra1, dec1], [ra2, dec2]] = line;
    
    // 두 점의 3D 좌표 계산
    const pos1 = AstronomyCalculator.equatorialToCartesian(ra1, dec1, 995);
    const pos2 = AstronomyCalculator.equatorialToCartesian(ra2, dec2, 995);
    
    // Line 객체 생성
    const geometry = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(pos1.x, pos1.y, pos1.z),
        new THREE.Vector3(pos2.x, pos2.y, pos2.z)
    ]);
    
    const material = new THREE.LineBasicMaterial({
        color: 0x88bbff,
        transparent: true,
        opacity: 0.85
    });
    
    const lineMesh = new THREE.Line(geometry, material);
    this.constellationLines.add(lineMesh);
});
```

### 4. 별자리 이미지 오버레이

```javascript
// 별자리 중심점 계산
let avgRa = 0, avgDec = 0, pointCount = 0;
constellation.lines.forEach(line => {
    const [[ra1, dec1], [ra2, dec2]] = line;
    avgRa += ra1 + ra2;
    avgDec += dec1 + dec2;
    pointCount += 2;
});
avgRa /= pointCount;
avgDec /= pointCount;

// 중심점의 3D 좌표 계산
const pos = AstronomyCalculator.equatorialToCartesian(avgRa, avgDec, 990);

// 텍스처 로드 및 Sprite 생성
const textureLoader = new THREE.TextureLoader();
textureLoader.load(constellation.image, (texture) => {
    const material = new THREE.SpriteMaterial({
        map: texture,
        transparent: true,
        opacity: 0.7
    });
    
    const sprite = new THREE.Sprite(material);
    sprite.position.set(pos.x, pos.y, pos.z);
    sprite.scale.set(width, height, 1);
    
    this.constellationLines.add(sprite);
});
```

### 5. 인터랙티브 컨트롤

#### 마우스 드래그 회전
```javascript
canvas.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    
    const deltaX = e.clientX - previousMousePosition.x;
    const deltaY = e.clientY - previousMousePosition.y;
    
    rotation.y += deltaX * 0.005;
    rotation.x += deltaY * 0.005;
    rotation.x = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, rotation.x));
    
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = rotation.y;
    this.camera.rotation.x = rotation.x;
});
```

#### 마우스 휠 줌
```javascript
canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const fov = this.camera.fov + e.deltaY * 0.05;
    this.camera.fov = Math.max(30, Math.min(100, fov));
    this.camera.updateProjectionMatrix();
});
```

### 6. Raycasting을 통한 툴팁

```javascript
checkIntersection() {
    this.raycaster.setFromCamera(this.mouse, this.camera);
    const intersects = this.raycaster.intersectObjects(
        this.constellationLines.children
    );
    
    for (let i = 0; i < intersects.length; i++) {
        const object = intersects[i].object;
        if (object.userData && object.userData.isLabel) {
            // 툴팁 표시
            this.tooltipTitle.textContent = object.userData.name;
            this.tooltipDesc.textContent = object.userData.description;
            this.tooltip.classList.add('visible');
            break;
        }
    }
}
```

### 7. GLSL 셰이더를 통한 은하수 배경

```glsl
// Fragment Shader
varying vec2 vUv;
uniform float time;

float random(vec2 st) {
    return fract(sin(dot(st.xy, vec2(12.9898,78.233))) * 43758.5453123);
}

void main() {
    // 은하수 밴드 효과
    float band = smoothstep(0.3, 0.5, abs(vUv.y - 0.5));
    float noise = random(vUv * 100.0);
    
    float alpha = (1.0 - band) * noise * 0.15;
    vec3 color = vec3(0.6, 0.7, 1.0);
    
    gl_FragColor = vec4(color, alpha);
}
```

---

## 핵심 기능 상세

### 1. 천문학적 계산

#### 율리우스 날짜
태양력 날짜를 천문학 계산에 사용되는 율리우스 날짜로 변환합니다.

```javascript
static getJulianDate(date) {
    const time = date.getTime();
    const tzOffset = date.getTimezoneOffset();
    return (time / 86400000) - (tzOffset / 1440) + 2440587.5;
}
```

#### 항성시 계산
지구의 자전에 따른 별의 위치 변화를 계산하기 위해 항성시를 사용합니다.

**그리니치 항성시 (GMST):**
```javascript
static getGreenwichMeanSiderealTime(date) {
    const jd = this.getJulianDate(date);
    const T = (jd - 2451545.0) / 36525.0;
    
    let gmst = 280.46061837 + 360.98564736629 * (jd - 2451545.0) +
        T * T * (0.000387933 - T / 38710000.0);
    
    gmst = gmst % 360;
    if (gmst < 0) gmst += 360;
    
    return gmst;
}
```

**지방 항성시 (LST):**
```javascript
static getLocalSiderealTime(longitude, date) {
    const gmst = this.getGreenwichMeanSiderealTime(date);
    let lst = gmst + longitude;
    
    lst = lst % 360;
    if (lst < 0) lst += 360;
    
    return lst;
}
```

#### 좌표 변환

**적도 좌표 → 카르테시안:**
```javascript
static equatorialToCartesian(ra, dec, radius = 1000) {
    const raDeg = ra * 15; // 시간 → 도
    const raRad = raDeg * Math.PI / 180;
    const decRad = dec * Math.PI / 180;
    
    const x = radius * Math.cos(decRad) * Math.cos(raRad);
    const y = radius * Math.cos(decRad) * Math.sin(raRad);
    const z = radius * Math.sin(decRad);
    
    return { x, y, z };
}
```

### 2. 별 시각화

#### 겉보기 등급 → 크기 변환
밝은 별일수록 크게 표시합니다.

```javascript
static magnitudeToSize(magnitude) {
    const minMag = -1.5;  // 시리우스
    const maxMag = 6.0;   // 육안 한계
    const minSize = 10.0;
    const maxSize = 80.0;
    
    const normalized = (magnitude - minMag) / (maxMag - minMag);
    const size = maxSize - (normalized * (maxSize - minSize));
    
    return Math.max(minSize, Math.min(maxSize, size));
}
```

#### B-V 색상 지수 → RGB 변환
별의 온도에 따른 실제 색상을 계산합니다.

```javascript
static colorIndexToRGB(colorIndex = 0) {
    const bv = Math.max(-0.4, Math.min(2.0, colorIndex));
    
    let r, g, b;
    
    if (bv < 0) {
        // 파란색 별 (고온)
        r = 155 + (bv + 0.4) * 250;
        g = 200 + (bv + 0.4) * 137.5;
        b = 255;
    } else if (bv < 0.5) {
        // 흰색 별
        r = 230 + bv * 50;
        g = 230 - bv * 60;
        b = 255 - bv * 110;
    } else if (bv < 1.0) {
        // 노란색 별
        r = 255;
        g = 230 - (bv - 0.5) * 200;
        b = 145 - (bv - 0.5) * 290;
    } else {
        // 주황색/빨간색 별 (저온)
        r = 255;
        g = 130 - (bv - 1.0) * 130;
        b = 0;
    }
    
    return `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`;
}
```

### 3. UI/UX 구현

#### 글래스모피즘 디자인
```css
background: rgba(255, 255, 255, 0.05);
backdrop-filter: blur(20px);
-webkit-backdrop-filter: blur(20px);
border: 1px solid rgba(255, 255, 255, 0.1);
```

#### 애니메이션
- CSS Keyframes를 통한 부드러운 전환
- Three.js requestAnimationFrame을 통한 60fps 렌더링

---

## 데이터 구조

### 별 데이터 (`star-data.json`)
```json
{
    "name": "Sirius",
    "ra": 6.7525,        // 적경 (시간 단위, 0-24)
    "dec": -16.7161,     // 적위 (도 단위, -90 ~ +90)
    "mag": -1.46,        // 겉보기 등급 (낮을수록 밝음)
    "bv": 0.0            // B-V 색상 지수 (-0.4 ~ 2.0)
}
```

### 별자리 데이터 (`constellations.js`)
```javascript
{
    "Ursa Major": {
        name: "큰곰자리 (북두칠성)",
        description: "설명...",
        image: "images/ursa_major.jpeg",
        lines: [
            [[ra1, dec1], [ra2, dec2]],  // 연결선
            ...
        ]
    }
}
```

---

## 성능 최적화

### 1. 렌더링 최적화
- **Instanced Rendering**: Points 시스템으로 140개 이상의 별을 단일 드로우 콜로 렌더링
- **BufferGeometry**: CPU-GPU 간 데이터 전송 최소화
- **Frustum Culling**: 카메라 시야 밖 객체 자동 제외

### 2. 메모리 최적화
- **텍스처 압축**: 별 텍스처는 64x64 크기로 제한
- **Geometry 재사용**: 동일한 별자리 선은 재사용

### 3. 계산 최적화
- **캐싱**: 항성시 계산 결과 캐싱
- **업데이트 최소화**: 애니메이션 루프에서 불필요한 계산 제거

---

## 향후 개선 방향

### 기능 추가
1. **별 검색 기능**: 별 이름으로 검색 및 하이라이트
2. **시간 이동**: 특정 날짜/시간으로 직접 이동
3. **별자리 필터**: 표시할 별자리 선택
4. **AR 모드**: 모바일에서 AR로 별자리 확인
5. **별자리 애니메이션**: 별자리 그림 연결 애니메이션

### 성능 개선
1. **Web Workers**: 항성시 계산을 웹 워커로 분리
2. **LOD (Level of Detail)**: 거리에 따른 별 상세도 조절
3. **별 데이터 확장**: 더 많은 별 추가 (현재 140개)

### UI/UX 개선
1. **다크/라이트 모드**: 테마 전환
2. **설정 저장**: 사용자 설정 로컬 저장
3. **투어 가이드**: 초보자를 위한 가이드
4. **공유 기능**: 현재 별자리 뷰 공유

### 기술 개선
1. **TypeScript 전환**: 타입 안정성 향상
2. **모듈 번들러**: Webpack/Vite 도입
3. **테스트 코드**: 단위 테스트 및 통합 테스트
4. **PWA 지원**: 오프라인 사용 가능

---

## 참고 자료

### 천문학 계산
- [IAU SOFA Library](https://www.iausofa.org/)
- [Astronomical Algorithms (Jean Meeus)](https://www.willbell.com/math/mc1.htm)

### Three.js
- [Three.js 공식 문서](https://threejs.org/docs/)
- [Three.js 예제](https://threejs.org/examples/)

### 좌표계 변환
- 적도 좌표계 (Equatorial Coordinate System)
- 고도-방위각 좌표계 (Horizontal Coordinate System)
- 항성시 (Sidereal Time)

---

## 라이선스

개인 프로젝트

---

**작성일**: 2026.1
**작성자**: Jinho Jung  
**버전**: 1.0

