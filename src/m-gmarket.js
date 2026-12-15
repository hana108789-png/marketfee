(function (root) {
  var SF = root.SF, F = SF.F, n = SF.n;
  SF.add({
    id: 'gmarket-kr', updated: '2026-12-15',
    news: [{ d: '2026-09-02', ko: '9월 2일부터 토스·하나페이·OK캐쉬백 등 가격비교·CPS 채널 경유 주문에 이용료 0% → 2% 추가. 계산기에 반영했습니다.', en: 'Since 2 Sep 2026, orders via price-comparison/CPS channels (e.g. Toss) pay an extra 2% fee (was 0%). Calculator updated.' }],
    currency: 'KRW', flag: '', platform: 'Gmarket / Auction', region: 'KR', countries: ['KR'], names: {ko: 'G마켓·옥션'},
    slug: { en: 'gmarket-auction-fee-calculator', ko: 'gmarket-auction-fee-calculator' },
    fields: [F.price(29900), F.shipping(3000), F.cost(12000), F.shipCost(3000),
      F.cat(['10', '8', '9', '6.5', '9', '9', '7', '9', '7', '13', '11', '10'], '10'), F.commission(10),
      { k: 'shipFee', l: 'shipFee', t: 'num', u: '%', d: 3.3, step: 0.1 },
      { k: 'svc', l: 'svc', t: 'num', u: 'cur', d: 0, step: 1 },
      F.orders(100), F.vat(10), F.other(), F.target()],
    fees: function (v) {
      var p = n(v.price);
      var com = p * n(v.commission) / 100, ship = n(v.shipping) * n(v.shipFee) / 100;
      return [{ k: 'commission', a: com }, { k: 'shipFee', a: ship },
        { k: 'vatOnFees', a: com * n(v.vat) / 100 }, { k: 'svc', a: n(v.svc) / Math.max(1, n(v.orders)) },
        { k: 'otherCost', a: (p + n(v.shipping)) * n(v.other) / 100 }];
    },
    sources: [{ n: 'G마켓 카테고리별 서비스이용료·서버이용료 안내 (ESM Plus 공식)', u: 'https://www.esmplus.com/commonpopup/gmarketusecost' },
      { n: 'ESM Plus 고객센터 – 제휴프로모션대행서비스이용료 안내 (공식)', u: 'https://cs.esmplus.com/cs/content/144' },
      { n: '전자신문: G마켓, 9월 2일부터 제휴채널 주문 이용료 2% 신설 (2026년 8월)', u: 'https://www.etnews.com/20260818000300' },
      { n: '전자신문: G마켓 빅스마일데이 쿠폰 서비스이용료 → 참여 수수료 3% (2025년 10월)', u: 'https://www.etnews.com/20251010000191' },
      { n: '레비오사: 11번가·옥션·G마켓 수수료 비교', u: 'https://leviosa.ai.kr/articles/platform-fee-comparison' },
      { n: '퍼센티: 옥션/G마켓 판매 수수료 및 마진 계산 방법', u: 'https://www.percenty.co.kr/blog/how-to-calculate-auction-gmarket-fee-and-margin' },
      { n: '올라: G마켓·옥션 정산 주기 및 수수료 산정', u: 'https://allra.co.kr/blogs/145' }],
    s: {
      ko: { title: 'G마켓·옥션 수수료 계산기 2026 | 카테고리별 서비스이용료·마진 계산', desc: 'G마켓과 옥션(ESM)의 카테고리별 서비스이용료(6.5~13%), 유료배송 배송비 수수료 3.3%, 서버이용료를 반영해 정산금액·순이익·마진율·손익분기 판매가를 무료로 계산합니다.', h1: 'G마켓·옥션 수수료 계산기 (2026년)', intro: 'G마켓과 옥션은 ESM Plus로 함께 운영되며 수수료 체계도 같습니다. 판매수수료는 카테고리별 서비스이용료로 6.5~13% 수준이고, 기준 금액은 판매가 + 주문옵션금액입니다. 유료배송이면 선결제 배송비에 3.3%가 별도로 붙습니다. 카테고리만 고르면 정산금액·순이익·손익분기 판매가가 바로 계산됩니다.',
        cats: ['패션의류 – 10%', '홈·키친·인테리어 – 8%', '식품·건강 – 9%', '디지털·가전 – 6.5%', '뷰티·화장품 – 9%', '스포츠·레저 – 9%', '도서·음반 – 7%', '출산·유아·완구 – 9%', '자동차용품 – 7%', '시계·주얼리 – 13%', '가방·잡화 – 11%', '기타 – 10%'],
        f: { commission: '서비스이용료 %', shipFee: '배송비 수수료 % (유료배송)', svc: '서버이용료 (월 55,000원, 전월 500만원 이상 시)' },
        fee: { commission: '서비스이용료', shipFee: '배송비 수수료', svc: '서버이용료 (주문당 배분)' },
        notes: ['서비스이용료 기준 = 판매가 + 주문옵션금액(또는 추가구성금액). 유료배송이면 선결제 배송비에 3.3%가 별도 부과됩니다.', 'G마켓과 옥션은 ESM Plus에서 함께 관리되며 카테고리 요율도 동일하게 적용됩니다.', '일부 상품은 카테고리 요율 대신 고정 수수료가 적용됩니다.', '2026년 9월 2일부터 토스·하나페이·OK캐쉬백 같은 가격비교·CPS 제휴채널을 거친 주문에는 수수료 기준금액의 2%(제휴프로모션대행서비스이용료)가 더 붙습니다. 해당 주문이면 상세 설정의 기타 비용 %에 2를 더하세요.', '서버이용료는 판매자 ID의 전월 상품판매대금이 500만원 이상이면 월 55,000원입니다(2024년 6월 1일부터). 기본값은 0이니 해당되면 55000을 입력하세요.', '빅스마일데이 같은 행사에서는 2025년 10월 31일부터 쿠폰 서비스이용료 대신 참여 수수료 3%(VAT 포함)가 붙습니다. 행사 참여 시 기타 비용 %에 넣으세요.', '카테고리별 정확한 요율은 ESM Plus 서비스이용료 안내에서 확인하세요.'],
        faq: [{ q: 'G마켓과 옥션 수수료가 같나요?', a: '네. 두 마켓은 ESM Plus 하나로 운영되고 카테고리별 서비스이용료 체계도 같습니다. 디지털·가전이 6.5%로 가장 낮고 시계·주얼리가 13% 수준입니다.' },
          { q: '수수료는 어떤 금액을 기준으로 계산되나요?', a: '판매가에 주문옵션금액(또는 추가구성금액)을 더한 금액입니다. 여기에 유료배송이면 선결제 배송비 × 3.3%가 추가됩니다.' },
          { q: '쿠폰 할인을 하면 수수료가 줄어드나요?', a: '2026년 9월 2일부터 G마켓은 판매자가 부담하는 할인(상품별 할인, 판매자 쿠폰, 복수구매 할인)을 수수료 기준금액에서 뺀다고 보도됐습니다. 10,000원 상품에 2,000원 판매자 쿠폰이면 8,000원에 수수료가 붙는 식입니다. 옥션 적용 여부는 확인되지 않았으니 ESM Plus 정산 내역으로 확인하세요. 이 방식이 맞다면 할인 뒤 금액을 판매가로 넣어 계산하면 됩니다.' },
          { q: '서버이용료가 있나요?', a: '판매자 ID의 전월 상품판매대금이 500만원 이상이면 월 55,000원이 부과됩니다(2024년 6월 1일부터). 기본값은 0이니 해당되면 55,000원을 입력하세요. 월 주문 수로 나눠 주문 1건당 부담으로 계산합니다.' }] },
      en: { title: 'Gmarket & Auction Fee Calculator 2026 – ESM Seller Fees', desc: 'Free Gmarket and Auction (ESM Korea) fee calculator: 6.5–13 % category service fee, 3.3 % paid-shipping fee, server fee, payout and net profit.', h1: 'Gmarket & Auction Fee Calculator (2026)', intro: 'Gmarket and Auction run on the same ESM Plus back end and share one fee schedule. The service fee is 6.5–13 % by category, charged on the selling price plus option price. Paid shipping adds a separate 3.3 %. Pick a category to see payout, net profit and break-even price.',
        cats: ['Fashion & clothing – 10 %', 'Home, kitchen & interior – 8 %', 'Food & health – 9 %', 'Digital & appliances – 6.5 %', 'Beauty & cosmetics – 9 %', 'Sports & leisure – 9 %', 'Books & music – 7 %', 'Baby, kids & toys – 9 %', 'Car accessories – 7 %', 'Watches & jewellery – 13 %', 'Bags & accessories – 11 %', 'Other – 10 %'],
        f: { commission: 'Service fee %', shipFee: 'Shipping fee % (paid shipping)', svc: 'Server fee (₩55,000/month if last month ≥ ₩5M)' },
        fee: { commission: 'Service fee', shipFee: 'Shipping fee', svc: 'Server fee (spread per order)' },
        notes: ['Service fee base = selling price + option price. Paid shipping is charged a separate 3.3 % on the prepaid shipping amount.', 'Gmarket and Auction are managed together in ESM Plus and use the same category rates.', 'Some products are charged a fixed fee instead of the category rate.', 'Since 2 September 2026, orders that come through price-comparison or CPS affiliate channels (Toss, Hana Pay, OK Cashbag etc.) pay an extra 2 % of the fee base. For those orders, add 2 to other costs % in the advanced settings.', 'The server fee is ₩55,000 a month when your seller ID sold ₩5M or more in the previous month (since 1 June 2024). It defaults to zero; enter 55000 if it applies.', 'At events such as Big Smile Day, a 3 % participation fee (VAT incl.) has replaced the coupon service fee since 31 October 2025. Add it to other costs % if you join.', 'Confirm exact category rates in the ESM Plus service fee guide.'],
        faq: [{ q: 'Do Gmarket and Auction charge the same fees?', a: 'Yes. Both run on ESM Plus and share the same category service fee schedule, from about 6.5 % for digital and appliances up to around 13 % for watches and jewellery.' },
          { q: 'What is the fee calculated on?', a: 'The selling price plus the option or add-on price. If you use paid shipping, 3.3 % of the prepaid shipping amount is added.' },
          { q: 'Do coupon discounts reduce the fee?', a: 'From 2 September 2026, Gmarket is reported to exclude seller-funded discounts (item discounts, seller coupons, multi-buy discounts) from the fee base: a ₩10,000 item with a ₩2,000 seller coupon is charged on ₩8,000. Whether Auction does the same is not confirmed, so check your ESM Plus settlement. If it applies, enter the discounted amount as the selling price.' },
          { q: 'Is there a server fee?', a: 'Yes, ₩55,000 a month when your seller ID sold ₩5M or more in the previous month (since 1 June 2024). The calculator defaults it to zero; enter 55000 if it applies and it is spread across your monthly orders.' }] }
    }
  });
})(typeof window !== 'undefined' ? window : global);
