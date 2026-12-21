export function Guide() {
  return (
    <main className="guide panel">
      <h1>구글 타임라인 이동 경로 보기</h1>
      <p>
        gtimeline은 휴대전화에서 내보낸 타임라인 JSON을 브라우저에서 열어 기기별 경로를
        다른 색으로 그립니다. 로그인 없이 기간을 골라 이동 거리를 비교할 수 있습니다.
      </p>
      <h2>타임라인을 어떻게 내보내나요?</h2>
      <ul>
        <li>
          <a href="https://support.google.com/maps/answer/6258979?hl=ko&amp;co=GENIE.Platform%3DAndroid">Android</a>
          {' '}설정 → 위치 → 위치 서비스 → 타임라인 → 타임라인 데이터 내보내기 → 계속 → 저장
        </li>
        <li>
          <a href="https://support.google.com/maps/answer/6258979?hl=ko&amp;co=GENIE.Platform%3DiOS">iPhone</a>
          {' '}Google 지도 앱 → 프로필 → 설정 → 개인 콘텐츠 → 타임라인 데이터 내보내기 → 파일에 저장
        </li>
      </ul>
      <p>
        내보낸 <b>Timeline.json</b>이나 <b>location-history.json</b>을 선택하거나 여기에 끌어다 놓으세요.
        여러 기기의 파일을 한 번에 열 수 있습니다.
      </p>
      <details>
        <summary>Google 로그인만으로 기록을 가져올 수 있나요?</summary>
        <p>아니요. gtimeline은 휴대전화에 저장된 타임라인을 계정에서 불러올 수 없습니다. 내보낸 파일은 로그인 없이 열 수 있습니다.</p>
      </details>
      <details>
        <summary>기존 Google Takeout 백업도 열 수 있나요?</summary>
        <p>
          예. 압축을 풀고 위치 기록이 담긴 <b>Records.json</b>을 선택하면 기기 태그별로
          경로를 나눕니다. <b>Semantic Location History</b>의 월별 JSON은 기기 정보가 없어
          하나의 경로로 합칩니다.
        </p>
      </details>
      <details>
        <summary>이동 거리는 어떻게 계산하나요?</summary>
        <p>
          선택한 기간에 기록된 좌표를 시간순으로 연결해 직선거리를 더합니다.
          비정상적으로 빠른 이동은 제외하며, 실제 도로를 따라 이동한 거리와 차이가 날 수 있습니다.
        </p>
      </details>
      <h2>위치 파일을 서버에 올리나요?</h2>
      <p>
        아니요. 파일은 브라우저에서만 읽습니다. Google Maps 모드에서는 화면에 보이는 지역의
        지도를 Google에 요청합니다. 오프라인 미리보기에서는 지도 요청이 없습니다.
        글꼴, 로그인 스크립트, 프로필 사진은 Google에서 불러올 수 있습니다.
        공개 사이트에서는 Google Analytics로 방문을 집계합니다. 위치 기록, 파일명, 로그인 정보는 분석에 보내지 않습니다.
      </p>
      <footer>
        <a href="https://github.com/2lab-ai/gtimeline">GitHub에서 소스 보기</a>
        <a href="mailto:?subject=gtimeline&amp;body=https%3A%2F%2F2lab-ai.github.io%2Fgtimeline%2F">앱 링크를 이메일로 공유</a>
      </footer>
    </main>
  )
}
