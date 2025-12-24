/**
 * 별자리 지도 메인 애플리케이션
 */

class StarMap {
    constructor() {
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.stars = null;
        this.constellationLines = null;
        this.userLocation = { latitude: 37.5665, longitude: 126.9780 }; // 기본값: 서울
        this.currentTime = new Date();
        this.timeSpeed = 1; // 1x = 실시간
        this.isAnimating = true;
        this.controls = null;
        this.gridGroup = null; // 그리드 그룹
        this.cardinalGroup = null; // 방향 표시 그룹
        this.gridVisible = true; // 그리드 표시 상태

        // Raycaster 초기화
        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();
        this.tooltip = document.getElementById('tooltip');
        this.tooltipTitle = document.querySelector('.tooltip-title');
        this.tooltipDesc = document.querySelector('.tooltip-desc');
        this.hoveredConstellation = null;

        this.init();
    }

    /**
     * Three.js 씬 초기화
     */
    init() {
        // 씬 생성
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x000510);

        // 카메라 설정
        this.camera = new THREE.PerspectiveCamera(
            75,
            window.innerWidth / window.innerHeight,
            0.1,
            5000
        );
        this.camera.position.set(0, 0, 0);
        // 별은 카메라 주변 반경 1000 이내의 구형으로 배치됨

        // 렌더러 설정
        this.renderer = new THREE.WebGLRenderer({
            antialias: true,
            alpha: true
        });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        document.getElementById('canvas-container').appendChild(this.renderer.domElement);

        // 기본 조명 (약간의 ambient light)
        const ambientLight = new THREE.AmbientLight(0x404040, 0.5);
        this.scene.add(ambientLight);

        // 마우스 컨트롤 설정
        this.setupControls();

        // 별 데이터 로드
        this.loadStars();

        // 별자리 선 로드
        this.loadConstellations();

        // 은하수 배경 추가
        this.addMilkyWay();

        // 지평선 추가
        this.addHorizon();

        // 좌표 그리드 추가
        this.addAzimuthGrid();
        this.addAltitudeGrid();

        // 동서남북 방향 표시
        this.addCardinalDirections();

        // 리사이즈 이벤트
        window.addEventListener('resize', () => this.onWindowResize(), false);

        // 애니메이션 시작
        this.animate();
    }

    /**
     * 마우스 컨트롤 설정
     */
    setupControls() {
        let isDragging = false;
        let previousMousePosition = { x: 0, y: 0 };
        let rotation = { x: 0, y: 0 };

        const canvas = this.renderer.domElement;

        canvas.addEventListener('mousedown', (e) => {
            isDragging = true;
            previousMousePosition = { x: e.clientX, y: e.clientY };
        });

        canvas.addEventListener('mousemove', (e) => {
            // 마우스 좌표 업데이트 (Raycasting용)
            this.mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
            this.mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;

            // 툴팁 위치 업데이트
            if (this.tooltip) {
                this.tooltip.style.left = `${e.clientX}px`;
                this.tooltip.style.top = `${e.clientY}px`;
            }

            // 별자리 라벨 위에 있을 때 커서 변경
            if (this.constellationLines) {
                this.raycaster.setFromCamera(this.mouse, this.camera);
                const intersects = this.raycaster.intersectObjects(this.constellationLines.children);
                let foundLabel = false;
                
                for (let i = 0; i < intersects.length; i++) {
                    const object = intersects[i].object;
                    if (object.userData && object.userData.isLabel) {
                        foundLabel = true;
                        break;
                    }
                }
                
                canvas.style.cursor = foundLabel ? 'pointer' : (isDragging ? 'grabbing' : 'grab');
            }

            if (!isDragging) return;

            const deltaX = e.clientX - previousMousePosition.x;
            const deltaY = e.clientY - previousMousePosition.y;

            rotation.y += deltaX * 0.005;
            rotation.x += deltaY * 0.005;

            // X 회전 제한
            rotation.x = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, rotation.x));

            this.camera.rotation.order = 'YXZ';
            this.camera.rotation.y = rotation.y;
            this.camera.rotation.x = rotation.x;

            previousMousePosition = { x: e.clientX, y: e.clientY };
        });

        canvas.addEventListener('mouseup', () => {
            isDragging = false;
            canvas.style.cursor = 'grab';
        });

        canvas.addEventListener('mouseleave', () => {
            isDragging = false;
            canvas.style.cursor = 'grab';
        });

        // 별자리 라벨 클릭 시 구글 검색
        canvas.addEventListener('click', (e) => {
            if (isDragging) return; // 드래그 중이면 무시

            this.raycaster.setFromCamera(this.mouse, this.camera);
            
            if (this.constellationLines) {
                const intersects = this.raycaster.intersectObjects(this.constellationLines.children);
                
                for (let i = 0; i < intersects.length; i++) {
                    const object = intersects[i].object;
                    if (object.userData && object.userData.isLabel) {
                        const constellationName = object.userData.name;
                        const searchQuery = encodeURIComponent(`${constellationName} 별자리`);
                        window.open(`https://www.google.com/search?q=${searchQuery}`, '_blank');
                        break;
                    }
                }
            }
        });

        // 줌 (마우스 휠)
        canvas.addEventListener('wheel', (e) => {
            e.preventDefault();
            const fov = this.camera.fov + e.deltaY * 0.05;
            this.camera.fov = Math.max(30, Math.min(100, fov));
            this.camera.updateProjectionMatrix();
        });
    }

    /**
     * 별 데이터 로드 및 렌더링
     */
    async loadStars() {
        try {
            const response = await fetch('star-data.json');
            const starData = await response.json();

            // 별 파티클 시스템 생성
            const geometry = new THREE.BufferGeometry();
            const positions = [];
            const colors = [];
            const sizes = [];

            starData.forEach(star => {
                const pos = AstronomyCalculator.equatorialToCartesian(
                    star.ra,
                    star.dec,
                    1000
                );

                positions.push(pos.x, pos.y, pos.z);

                // 별 색상 (B-V 색상 지수 사용)
                const colorStr = AstronomyCalculator.colorIndexToRGB(star.bv || 0);
                const color = new THREE.Color(colorStr);
                colors.push(color.r, color.g, color.b);

                // 별 크기 (등급 기반)
                const size = AstronomyCalculator.magnitudeToSize(star.mag);
                sizes.push(size);
            });

            geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
            geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
            geometry.setAttribute('size', new THREE.Float32BufferAttribute(sizes, 1));

            // 간단한 PointsMaterial 사용 (확실히 보이도록)
            const material = new THREE.PointsMaterial({
                size: 15,  // 모든 별을 15픽셀로 통일
                vertexColors: true,
                transparent: true,
                opacity: 0.9,
                sizeAttenuation: false,  // 거리에 관계없이 같은 크기
                map: this.createCircleTexture(),
                alphaTest: 0.01,
                depthWrite: false
            });

            this.stars = new THREE.Points(geometry, material);
            this.scene.add(this.stars);

            console.log(`✅ ${starData.length}개의 별 로딩 완료`);
            console.log(`📊 별 크기 범위: ${Math.min(...sizes).toFixed(1)} ~ ${Math.max(...sizes).toFixed(1)} 픽셀`);
            console.log(`⭐ 모든 별이 15픽셀 크기로 표시됩니다`);

            // UI에 별 개수 표시
            const starCountElement = document.getElementById('star-count');
            if (starCountElement) {
                starCountElement.textContent = `${starData.length}개`;
            }

            // 초기 회전 설정
            this.updateStarRotation();

            // 위치 정보 가져오기
            this.getUserLocation();

        } catch (error) {
            console.error('❌ 별 데이터 로드 실패:', error);
        }
    }

    /**
     * 원형 텍스처 생성 (별 모양용)
     */
    createCircleTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 64;
        canvas.height = 64;
        const ctx = canvas.getContext('2d');

        // 그라디언트로 부드러운 원 그리기
        const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
        gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
        gradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.5)');
        gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');

        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 64, 64);

        const texture = new THREE.CanvasTexture(canvas);
        texture.needsUpdate = true;
        return texture;
    }

    /**
   * 별자리 선 로드
   */
    async loadConstellations() {
        // constellationLines는 전역 변수로 로드됨
        if (typeof constellationLines === 'undefined') return;

        this.constellationLines = new THREE.Group();

        Object.keys(constellationLines).forEach(key => {
            const constellation = constellationLines[key];

            constellation.lines.forEach(line => {
                const [[ra1, dec1], [ra2, dec2]] = line;

                const pos1 = AstronomyCalculator.equatorialToCartesian(ra1, dec1, 995);
                const pos2 = AstronomyCalculator.equatorialToCartesian(ra2, dec2, 995);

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

            // 별자리 라벨 추가
            if (constellation.lines.length > 0) {
                const firstLine = constellation.lines[0];
                const [[ra, dec]] = firstLine;
                const pos = AstronomyCalculator.equatorialToCartesian(ra, dec, 1005);

                const labelDiv = document.createElement('div');
                labelDiv.className = 'constellation-label';
                labelDiv.textContent = constellation.name;
                labelDiv.style.cssText = `
          color: rgba(74, 159, 255, 0.8);
          font-size: 14px;
          font-weight: 600;
          font-family: 'Space Grotesk', sans-serif;
          text-shadow: 0 0 10px rgba(74, 159, 255, 0.5);
          pointer-events: none;
          user-select: none;
        `;

                // CSS2D 라벨 대신 간단한 Sprite 텍스트로 구현
                const canvas = document.createElement('canvas');
                const context = canvas.getContext('2d');
                canvas.width = 512;
                canvas.height = 128;

                // 그림자 효과
                context.shadowColor = 'rgba(0, 0, 0, 0.8)';
                context.shadowBlur = 8;
                context.shadowOffsetX = 2;
                context.shadowOffsetY = 2;

                context.fillStyle = 'rgba(136, 187, 255, 1.0)';
                context.font = 'bold 48px Space Grotesk, sans-serif';
                context.textAlign = 'center';
                context.textBaseline = 'middle';
                context.fillText(constellation.name, 256, 64);

                const texture = new THREE.CanvasTexture(canvas);
                const spriteMaterial = new THREE.SpriteMaterial({
                    map: texture,
                    transparent: true,
                    opacity: 0.95,
                    depthTest: false
                });

                const sprite = new THREE.Sprite(spriteMaterial);
                sprite.position.set(pos.x, pos.y, pos.z);
                sprite.scale.set(200, 50, 1);

                // Raycasting을 위한 사용자 데이터 저장
                sprite.userData = {
                    isLabel: true,
                    name: constellation.name,
                    description: constellation.description || "설명이 없습니다."
                };

                this.constellationLines.add(sprite);
            }

            // 별자리 이미지 추가
            if (constellation.image) {
                // 별자리의 중심점 계산
                let avgRa = 0;
                let avgDec = 0;
                let pointCount = 0;

                constellation.lines.forEach(line => {
                    const [[ra1, dec1], [ra2, dec2]] = line;
                    avgRa += ra1;
                    avgDec += dec1;
                    avgRa += ra2;
                    avgDec += dec2;
                    pointCount += 2;
                });

                if (pointCount > 0) {
                    avgRa /= pointCount;
                    avgDec /= pointCount;

                    const pos = AstronomyCalculator.equatorialToCartesian(avgRa, avgDec, 990); // 별보다 약간 뒤에

                    const textureLoader = new THREE.TextureLoader();
                    textureLoader.load(
                        constellation.image,
                        (texture) => {
                            // 텍스처가 로드된 후 크기 계산
                            const imageAspect = texture.image.width / texture.image.height;
                            const baseSize = 500; // 기본 크기 증가
                            const width = baseSize * imageAspect;
                            const height = baseSize;

                            const material = new THREE.SpriteMaterial({
                                map: texture,
                                transparent: true,
                                opacity: 0.7, // 더 잘 보이도록 투명도 증가
                                blending: THREE.NormalBlending, // AdditiveBlending 대신 NormalBlending 사용
                                depthWrite: false,
                                depthTest: true
                            });

                            const sprite = new THREE.Sprite(material);
                            sprite.position.set(pos.x, pos.y, pos.z);
                            sprite.scale.set(width, height, 1);

                            // 이미지도 Raycasting 대상에 포함
                            sprite.userData = {
                                isLabel: true,
                                isImage: true, // 이미지임을 표시
                                name: constellation.name,
                                description: constellation.description || "설명이 없습니다."
                            };

                            this.constellationLines.add(sprite);
                            console.log(`✅ 별자리 이미지 로드 완료: ${constellation.name}`);
                        },
                        undefined,
                        (error) => {
                            console.error(`❌ 별자리 이미지 로드 실패 (${constellation.name}):`, error);
                        }
                    );
                }
            }
        });

        this.scene.add(this.constellationLines);
    }

    /**
     * 은하수 배경 추가
     */
    addMilkyWay() {
        const milkyWayGeometry = new THREE.SphereGeometry(980, 64, 64);
        const milkyWayMaterial = new THREE.ShaderMaterial({
            uniforms: {
                time: { value: 0 }
            },
            vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
            fragmentShader: `
        varying vec2 vUv;
        uniform float time;
        
        // 간단한 노이즈 함수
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
      `,
            transparent: true,
            side: THREE.BackSide,
            depthWrite: false
        });

        const milkyWay = new THREE.Mesh(milkyWayGeometry, milkyWayMaterial);
        this.scene.add(milkyWay);
    }

    /**
     * 지평선 추가
     */
    addHorizon() {
        const horizonGeometry = new THREE.RingGeometry(900, 1000, 64);
        const horizonMaterial = new THREE.ShaderMaterial({
            uniforms: {
                color1: { value: new THREE.Color(0x001020) },
                color2: { value: new THREE.Color(0x000510) }
            },
            vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
            fragmentShader: `
        uniform vec3 color1;
        uniform vec3 color2;
        varying vec2 vUv;
        
        void main() {
          float mixValue = smoothstep(0.0, 1.0, vUv.y);
          vec3 color = mix(color1, color2, mixValue);
          gl_FragColor = vec4(color, 0.5);
        }
      `,
            transparent: true,
            side: THREE.DoubleSide
        });

        const horizon = new THREE.Mesh(horizonGeometry, horizonMaterial);
        horizon.rotation.x = Math.PI / 2;
        this.scene.add(horizon);
    }

    /**
     * 동서남북 방향 표시 추가
     */
    addCardinalDirections() {
        this.cardinalGroup = new THREE.Group();
        const directions = [
            { label: '북 (N)', angle: 0, color: 'rgba(255, 100, 100, 1.0)' },
            { label: '동 (E)', angle: 90, color: 'rgba(100, 255, 100, 1.0)' },
            { label: '남 (S)', angle: 180, color: 'rgba(100, 100, 255, 1.0)' },
            { label: '서 (W)', angle: 270, color: 'rgba(255, 255, 100, 1.0)' }
        ];

        directions.forEach(dir => {
            const angleRad = (dir.angle * Math.PI) / 180;
            const radius = 950;
            const x = radius * Math.sin(angleRad);
            const z = radius * Math.cos(angleRad);

            // 텍스트 라벨
            const canvas = document.createElement('canvas');
            const context = canvas.getContext('2d');
            canvas.width = 256;
            canvas.height = 128;

            context.shadowColor = 'rgba(0, 0, 0, 0.8)';
            context.shadowBlur = 10;
            context.shadowOffsetX = 2;
            context.shadowOffsetY = 2;

            context.fillStyle = dir.color;
            context.font = 'bold 64px Space Grotesk, sans-serif';
            context.textAlign = 'center';
            context.textBaseline = 'middle';
            context.fillText(dir.label, 128, 64);

            const texture = new THREE.CanvasTexture(canvas);
            const spriteMaterial = new THREE.SpriteMaterial({
                map: texture,
                transparent: true,
                opacity: 0.9,
                depthTest: false
            });

            const sprite = new THREE.Sprite(spriteMaterial);
            sprite.position.set(x, 0, z);
            sprite.scale.set(150, 75, 1);
            this.cardinalGroup.add(sprite);
        });

        this.scene.add(this.cardinalGroup);
    }

    /**
     * 방위각 그리드 추가 (30도 간격)
     */
    addAzimuthGrid() {
        this.gridGroup = new THREE.Group();
        const radius = 900;

        // 30도 간격으로 세로 그리드 라인
        for (let i = 0; i < 12; i++) {
            const angle = (i * 30 * Math.PI) / 180;
            const points = [];

            for (let r = 0; r <= radius; r += 50) {
                const x = r * Math.sin(angle);
                const z = r * Math.cos(angle);
                points.push(new THREE.Vector3(x, 0, z));
            }

            const geometry = new THREE.BufferGeometry().setFromPoints(points);
            const material = new THREE.LineBasicMaterial({
                color: 0x404060,
                transparent: true,
                opacity: 0.3
            });

            const line = new THREE.Line(geometry, material);
            this.gridGroup.add(line);
        }

        this.scene.add(this.gridGroup);
    }

    /**
     * 고도 그리드 추가 (동심원)
     */
    addAltitudeGrid() {
        if (!this.gridGroup) this.gridGroup = new THREE.Group();
        const angles = [30, 60]; // 30도, 60도 고도

        angles.forEach(altitude => {
            const radius = 900 * Math.cos((altitude * Math.PI) / 180);
            const height = 900 * Math.sin((altitude * Math.PI) / 180);

            const geometry = new THREE.RingGeometry(
                radius - 2,
                radius + 2,
                64
            );

            const material = new THREE.MeshBasicMaterial({
                color: 0x404060,
                transparent: true,
                opacity: 0.3,
                side: THREE.DoubleSide
            });

            const ring = new THREE.Mesh(geometry, material);
            ring.rotation.x = Math.PI / 2;
            ring.position.y = height;
            this.gridGroup.add(ring);
        });
    }

    /**
     * 사용자 위치 가져오기
     */
    getUserLocation() {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    this.userLocation = {
                        latitude: position.coords.latitude,
                        longitude: position.coords.longitude
                    };
                    this.updateLocationDisplay();
                    this.updateStarRotation();
                },
                (error) => {
                    console.log('위치 정보를 가져올 수 없습니다. 기본값(서울) 사용:', error);
                    this.updateLocationDisplay();
                }
            );
        }
    }

    /**
     * 위치 표시 업데이트
     */
    updateLocationDisplay() {
        const latElement = document.getElementById('latitude');
        const lonElement = document.getElementById('longitude');

        if (latElement) {
            latElement.textContent = this.userLocation.latitude.toFixed(4);
        }
        if (lonElement) {
            lonElement.textContent = this.userLocation.longitude.toFixed(4);
        }
    }

    /**
     * 별 회전 업데이트 (시간과 위치 기반)
     */
    updateStarRotation() {
        if (!this.stars) return;

        const lst = AstronomyCalculator.getLocalSiderealTime(
            this.userLocation.longitude,
            this.currentTime
        );

        // 항성시에 따라 천구 회전
        const rotation = (lst * Math.PI) / 180;
        this.stars.rotation.y = rotation;

        if (this.constellationLines) {
            this.constellationLines.rotation.y = rotation;
        }

        // 위도에 따라 천구 기울이기
        const latRotation = ((90 - this.userLocation.latitude) * Math.PI) / 180;
        this.stars.rotation.x = latRotation;

        if (this.constellationLines) {
            this.constellationLines.rotation.x = latRotation;
        }
    }

    /**
     * 시간 업데이트
     */
    updateTime() {
        if (!this.isAnimating) return;

        // 시간 증가 (timeSpeed에 따라)
        const increment = this.timeSpeed * 60; // 60초 단위
        this.currentTime = new Date(this.currentTime.getTime() + increment);

        // 시간 표시 업데이트
        const timeElement = document.getElementById('current-time');
        if (timeElement) {
            timeElement.textContent = this.currentTime.toLocaleString('ko-KR', {
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit'
            });
        }

        this.updateStarRotation();
    }

    /**
     * 윈도우 리사이즈
     */
    onWindowResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    /**
     * Raycasting으로 별자리 라벨 호버 확인
     */
    checkIntersection() {
        if (!this.constellationLines) return;

        this.raycaster.setFromCamera(this.mouse, this.camera);

        // 별자리 그룹의 자식들(선, 라벨) 중 라벨만 체크
        const intersects = this.raycaster.intersectObjects(this.constellationLines.children);

        let foundLabel = false;

        for (let i = 0; i < intersects.length; i++) {
            const object = intersects[i].object;
            if (object.userData && object.userData.isLabel) {
                foundLabel = true;

                // 툴팁 표시
                if (this.tooltip && this.tooltipTitle && this.tooltipDesc) {
                    this.tooltipTitle.textContent = object.userData.name;
                    this.tooltipDesc.textContent = object.userData.description;
                    this.tooltip.classList.add('visible');
                }
                break;
            }
        }

        if (!foundLabel && this.tooltip) {
            this.tooltip.classList.remove('visible');
        }
    }

    /**
     * 애니메이션 루프
     */
    animate() {
        requestAnimationFrame(() => this.animate());

        this.updateTime();
        this.checkIntersection();
        this.renderer.render(this.scene, this.camera);
    }

    /**
     * 시간 속도 설정
     */
    setTimeSpeed(speed) {
        this.timeSpeed = speed;
    }

    /**
     * 애니메이션 토글
     */
    toggleAnimation() {
        this.isAnimating = !this.isAnimating;
        return this.isAnimating;
    }

    /**
     * 현재 시간으로 리셋
     */
    resetToNow() {
        this.currentTime = new Date();
        this.updateStarRotation();
    }

    /**
     * 그리드 표시/숨기기 토글
     */
    toggleGrid() {
        this.gridVisible = !this.gridVisible;

        if (this.gridGroup) {
            this.gridGroup.visible = this.gridVisible;
        }
        if (this.cardinalGroup) {
            this.cardinalGroup.visible = this.gridVisible;
        }

        return this.gridVisible;
    }
}

// 앱 시작
let starMap;
window.addEventListener('DOMContentLoaded', () => {
    starMap = new StarMap();

    // UI 컨트롤 이벤트
    const speedSlider = document.getElementById('time-speed');
    const speedValue = document.getElementById('speed-value');
    const playPauseBtn = document.getElementById('play-pause');
    const resetBtn = document.getElementById('reset-time');

    if (speedSlider) {
        speedSlider.addEventListener('input', (e) => {
            const speeds = [1, 10, 100, 1000, 10000];
            const speed = speeds[parseInt(e.target.value)];
            starMap.setTimeSpeed(speed);
            if (speedValue) {
                speedValue.textContent = speed === 1 ? '1x' : `${speed}x`;
            }
        });
    }

    if (playPauseBtn) {
        playPauseBtn.addEventListener('click', () => {
            const isPlaying = starMap.toggleAnimation();
            playPauseBtn.innerHTML = isPlaying
                ? '<i data-lucide="pause"></i><span>일시정지</span>'
                : '<i data-lucide="play"></i><span>재생</span>';
            lucide.createIcons({ root: playPauseBtn });
        });
    }

    if (resetBtn) {
        resetBtn.addEventListener('click', () => {
            starMap.resetToNow();
        });
    }

    // 줌 컨트롤
    const zoomInBtn = document.getElementById('zoom-in');
    const zoomOutBtn = document.getElementById('zoom-out');
    const resetViewBtn = document.getElementById('reset-view');

    if (zoomInBtn) {
        zoomInBtn.addEventListener('click', () => {
            starMap.camera.fov = Math.max(20, starMap.camera.fov - 10);
            starMap.camera.updateProjectionMatrix();
        });
    }

    if (zoomOutBtn) {
        zoomOutBtn.addEventListener('click', () => {
            starMap.camera.fov = Math.min(120, starMap.camera.fov + 10);
            starMap.camera.updateProjectionMatrix();
        });
    }

    if (resetViewBtn) {
        resetViewBtn.addEventListener('click', () => {
            starMap.camera.fov = 75;
            starMap.camera.rotation.set(0, 0, 0);
            starMap.camera.updateProjectionMatrix();
        });
    }

    // 그리드 토글
    const toggleGridBtn = document.getElementById('toggle-grid');
    const gridStatus = document.getElementById('grid-status');

    if (toggleGridBtn) {
        toggleGridBtn.addEventListener('click', () => {
            const isVisible = starMap.toggleGrid();
            if (gridStatus) {
                gridStatus.textContent = isVisible ? '그리드 숨기기' : '그리드 보이기';
            }
        });
    }
});
