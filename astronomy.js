/**
 * 천문학적 계산을 위한 유틸리티 함수들
 */

class AstronomyCalculator {
  /**
   * 율리우스 날짜 계산
   * @param {Date} date - 계산할 날짜
   * @returns {number} 율리우스 날짜
   */
  static getJulianDate(date) {
    const time = date.getTime();
    const tzOffset = date.getTimezoneOffset();
    return (time / 86400000) - (tzOffset / 1440) + 2440587.5;
  }

  /**
   * 그리니치 항성시 계산 (GMST)
   * @param {Date} date - 계산할 날짜
   * @returns {number} 그리니치 항성시 (도 단위)
   */
  static getGreenwichMeanSiderealTime(date) {
    const jd = this.getJulianDate(date);
    const T = (jd - 2451545.0) / 36525.0;

    // GMST at 0h UT
    let gmst = 280.46061837 + 360.98564736629 * (jd - 2451545.0) +
      T * T * (0.000387933 - T / 38710000.0);

    // Normalize to 0-360
    gmst = gmst % 360;
    if (gmst < 0) gmst += 360;

    return gmst;
  }

  /**
   * 지방 항성시 계산 (LST)
   * @param {number} longitude - 경도 (도 단위, 동쪽이 양수)
   * @param {Date} date - 계산할 날짜
   * @returns {number} 지방 항성시 (도 단위)
   */
  static getLocalSiderealTime(longitude, date) {
    const gmst = this.getGreenwichMeanSiderealTime(date);
    let lst = gmst + longitude;

    // Normalize to 0-360
    lst = lst % 360;
    if (lst < 0) lst += 360;

    return lst;
  }

  /**
   * 적도 좌표계를 3D 카르테시안 좌표로 변환
   * @param {number} ra - 적경 (시간 단위, 0-24)
   * @param {number} dec - 적위 (도 단위, -90 ~ +90)
   * @param {number} radius - 반지름 (기본값: 1000)
   * @returns {object} {x, y, z} 좌표
   */
  static equatorialToCartesian(ra, dec, radius = 1000) {
    // 적경을 도 단위로 변환 (시간 → 도)
    const raDeg = ra * 15; // 1시간 = 15도

    // 라디안으로 변환
    const raRad = raDeg * Math.PI / 180;
    const decRad = dec * Math.PI / 180;

    // 구면 좌표 → 카르테시안 좌표
    const x = radius * Math.cos(decRad) * Math.cos(raRad);
    const y = radius * Math.cos(decRad) * Math.sin(raRad);
    const z = radius * Math.sin(decRad);

    return { x, y, z };
  }

  /**
   * 겉보기 등급을 별의 크기로 변환
   * @param {number} magnitude - 겉보기 등급
   * @returns {number} 렌더링할 별의 크기
   */
  static magnitudeToSize(magnitude) {
    // 등급이 낮을수록 밝은 별 (크게 표시)
    // -1.5 (시리우스) ~ 6.0 (육안 한계)
    const minMag = -1.5;
    const maxMag = 6.0;
    const minSize = 10.0;  // 최소 크기 증가
    const maxSize = 80.0;  // 최대 크기 대폭 증가

    // 정규화 및 역전환 (밝을수록 크게)
    const normalized = (magnitude - minMag) / (maxMag - minMag);
    const size = maxSize - (normalized * (maxSize - minSize));

    return Math.max(minSize, Math.min(maxSize, size));
  }

  /**
   * 별의 온도(색상 지수)를 색상으로 변환
   * @param {number} colorIndex - B-V 색상 지수 (-0.4 ~ 2.0)
   * @returns {string} 16진수 색상 코드
   */
  static colorIndexToRGB(colorIndex = 0) {
    // B-V 색상 지수: 파란색(-0.4) ~ 빨간색(2.0)
    // 기본값 0은 흰색 (태양과 유사)

    const bv = Math.max(-0.4, Math.min(2.0, colorIndex));

    let r, g, b;

    if (bv < 0) {
      // 파란색 별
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
      // 주황색/빨간색 별
      r = 255;
      g = 130 - (bv - 1.0) * 130;
      b = 0;
    }

    r = Math.round(Math.max(0, Math.min(255, r)));
    g = Math.round(Math.max(0, Math.min(255, g)));
    b = Math.round(Math.max(0, Math.min(255, b)));

    return `rgb(${r}, ${g}, ${b})`;
  }

  /**
   * 고도-방위각 좌표계를 적도 좌표계로 변환
   * @param {number} altitude - 고도 (도 단위)
   * @param {number} azimuth - 방위각 (도 단위, 북쪽 기준 시계방향)
   * @param {number} latitude - 관측자 위도 (도 단위)
   * @param {number} lst - 지방 항성시 (도 단위)
   * @returns {object} {ra, dec} 적경(시간), 적위(도)
   */
  static horizontalToEquatorial(altitude, azimuth, latitude, lst) {
    const altRad = altitude * Math.PI / 180;
    const azRad = azimuth * Math.PI / 180;
    const latRad = latitude * Math.PI / 180;

    // 적위 계산
    const sinDec = Math.sin(altRad) * Math.sin(latRad) +
      Math.cos(altRad) * Math.cos(latRad) * Math.cos(azRad);
    const dec = Math.asin(sinDec) * 180 / Math.PI;

    // 시간각 계산
    const cosHA = (Math.sin(altRad) - Math.sin(latRad) * Math.sin(dec * Math.PI / 180)) /
      (Math.cos(latRad) * Math.cos(dec * Math.PI / 180));
    let ha = Math.acos(Math.max(-1, Math.min(1, cosHA))) * 180 / Math.PI;

    if (Math.sin(azRad) > 0) ha = 360 - ha;

    // 적경 계산 (LST - 시간각)
    let ra = lst - ha;
    if (ra < 0) ra += 360;
    ra = ra / 15; // 도 → 시간

    return { ra, dec };
  }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = AstronomyCalculator;
}
