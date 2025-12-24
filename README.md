# 별자리 지도 - STARMAP ✨

![STARMAP](splash.jpg)

## 🌌 개요
위치와 시간 기반 실시간 3D 별자리 지도 웹 애플리케이션

**🔗 Live Demo**: [https://jvibeschool.org/STARMAP/](https://jvibeschool.org/STARMAP/)

## ✨ 주요 기능
- 🌟 **140개 이상의 실제 별 데이터** - 크기 5~40 픽셀로 최적화
- 🎯 **주요 별자리 연결선 및 한글 이름 표시**
- 🕐 **시간 흐름 애니메이션** - 1x ~ 10,000x 속도 조절
- 📍 **위치 기반 정확한 별자리 표시** - GPS 위치 정보 활용
- 🔍 **줌 인/아웃 기능** - 버튼 및 마우스 휠 지원
- 🖱️ **별자리 클릭 검색** - 별자리 이름 클릭 시 구글 검색
- 🎨 **프리미엄 글래스모피즘 UI** - 모던하고 세련된 디자인
- ℹ️ **프로젝트 정보 모달** - 스플래시 화면으로 기술 스택 및 제작자 정보 표시

## 🚀 빠른 시작

### 로컬 실행
```bash
# 프로젝트 클론
git clone https://github.com/yourusername/starmap.git
cd starmap

# 로컬 서버 실행 (Python 3)
python3 -m http.server 8000

# 또는 Node.js
npx http-server -p 8000
```

브라우저에서 http://localhost:8000 접속

### 기본 조작
- **마우스 드래그**: 360도 시점 회전
- **마우스 휠**: 줌 인/아웃
- **➕/➖ 버튼**: 단계별 확대/축소
- **시간 슬라이더**: 별의 움직임 속도 조절 (1x ~ 10,000x)
- **별자리 이름 클릭**: 해당 별자리 구글 검색
- **⭐ 아이콘 클릭**: 프로젝트 정보 모달 표시

## 📁 파일 구조
```
STARMAP/
├── index.html          # 메인 페이지
├── styles.css          # 글래스모피즘 스타일
├── astronomy.js        # 천문학 계산 모듈
├── constellations.js   # 별자리 데이터
├── starmap.js          # Three.js 메인 앱
├── star-data.json      # 140개 별 카탈로그
├── splash.jpg          # 스플래시 이미지
├── images/             # 별자리 이미지
├── README.md           # 사용 가이드
├── TECHNICAL_DOCS.md   # 기술 문서
└── test.html           # 디버그용 테스트 페이지
```

## 🛠️ 기술 스택
- **Three.js r128** - 3D 렌더링 엔진
- **Vanilla JavaScript** - 프레임워크 없는 순수 JS
- **Custom GLSL Shaders** - 별 효과 및 시각화
- **Google Fonts** - Inter, Space Grotesk
- **Lucide Icons** - 모던 아이콘 세트

## 🎯 최근 업데이트 (2026.1)
- ✅ 별 크기 5배 증가 (1-8 → 5-40)
- ✅ 별자리 라벨 크기 2배 증가
- ✅ 별자리 선 밝기 대폭 향상
- ✅ 컨트롤 패널 우측 이동
- ✅ 줌 인/아웃 버튼 추가
- ✅ 별자리 클릭 시 구글 검색 기능
- ✅ 스플래시 모달 추가 (프로젝트 정보)
- ✅ 제작자 링크 추가 (jvibeschool.com)

## 🌐 브라우저 요구사항
- Chrome 90+
- Edge 90+
- Firefox 88+
- Safari 14+
- **WebGL 지원 필수**

## 📸 스크린샷
프로젝트를 실행하면 다음과 같은 화면을 볼 수 있습니다:
- 실시간 별자리 지도 (3D 뷰)
- 위치 및 시간 정보 패널
- 시간 제어 및 화면 제어 패널
- 별자리 이름 툴팁 및 클릭 검색

## 🤝 기여
이슈 및 풀 리퀘스트를 환영합니다!

## 📄 라이선스
개인 프로젝트 - MIT License

## 👨‍💻 제작자
**Jinho Jung**
- Website: [jvibeschool.com](https://jvibeschool.com)
- Project: [STARMAP Live Demo](https://jvibeschool.org/STARMAP/)

---
Made with ✨ by Jinho Jung | 2026.1
