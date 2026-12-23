(function (root) {
  var SF = root.SF, F = SF.F, n = SF.n;
  SF.add({
    id: '11st-kr', updated: '2026-12-22',
    news: [{ d: '2026-12-22', ko: '카테고리 요율을 바로잡았습니다. 패션·뷰티·생활용품·가공식품은 13%, 가전은 9%, 도서는 15%입니다. 그동안 7~12%로 낮게 넣어 두어 수수료가 실제보다 적게 나왔습니다.', en: 'Correction: most categories are 13 % (electronics 9 %, books 15 %), VAT included. Our earlier 7–12 % rates were too low, so fees came out smaller than they really are.' }],
    currency: 'KRW', flag: '', platform: '11st', region: 'KR', countries: ['KR'], names: {ko: '11번가'},
    slug: { en: '11st-fee-calculator', ko: '11st-fee-calculator' },
    fields: [F.price(29900), F.shipping(3000), F.cost(12000), F.shipCost(3000),
      F.cat(['13', '13', '13', '9', '13', '13', '15', '13', '13', '13', '13', '13', '12', '7', '11', '9', '7', '9'], '13'), F.commission(13),
      { k: 'shipFee', l: 'shipFee', t: 'num', u: '%', d: 3.3, step: 0.1 },
      { k: 'aff', l: 'aff', t: 'num', u: '%', d: 0, step: 0.1 },
      { k: 'svc', l: 'svc', t: 'sel', d: '0', o: [{ l: 'svc0', v: '0' }, { l: 'svc1', v: '77000' }] },
      F.orders(100), F.vat(10), F.other(), F.target()],
    fees: function (v) {
      var p = n(v.price);
      // Every 11st fee is quoted VAT included, so a VAT-registered seller gets 1/11 of it back.
      var com = p * n(v.commission) / 100, ship = n(v.shipping) * n(v.shipFee) / 100, aff = p * n(v.aff) / 100, svc = n(v.svc) / Math.max(1, n(v.orders));
      return [{ k: 'commission', a: com }, { k: 'shipFee', a: ship }, { k: 'aff', a: aff },
        { k: 'svc', a: svc }, { k: 'vatBack', a: n(v.vat) ? 0 : -(com + ship + aff + svc) / 11 },
        { k: 'otherCost', a: (p + n(v.shipping)) * n(v.other) / 100 }];
    },
    sources: [{ n: '전자신문: 11번가도 판매자에 선결제 배송비 수수료 부과', u: 'https://www.etnews.com/20220202000077' }, { n: '윈들리: 11번가 입점·수수료·정산 가이드', u: 'https://www.windly.cc/blog/11st-onboarding-fee-settlement-guide' },
      { n: '11번가 카테고리별 서비스이용료 안내 (공식, 셀러오피스 로그인 필요)', u: 'https://soffice.11st.co.kr/product/NoticeServcefeePop.tmall?method=getNoticeServcefeePop' },
      { n: 'KDP: 11번가 세부 카테고리 요율 (공식 안내 기준 정리)', u: 'https://tools.kdpmkt.com/11st-fees/' },
      { n: '뉴스1: 11번가, 2025년 4월 85개 카테고리 수수료 인하', u: 'https://www.news1.kr/industry/distribution/5735328' }],
    s: {
      ko: { title: '11번가 수수료 계산기 2026 | 카테고리별 판매수수료·배송비 수수료·마진', desc: '11번가 카테고리별 판매수수료(7~15%, 대부분 13%), 유료배송 배송비 수수료 3.3%, 제휴수수료, 서버이용료 77,000원까지 반영해 정산금액·순이익·마진율·손익분기 판매가를 무료로 계산합니다.', h1: '11번가 수수료 계산기 (2026년)', intro: '11번가 판매수수료는 대부분의 카테고리에서 13%이고 가전 9%, 도서 15%처럼 일부만 다릅니다(부가세 포함). 할인 전 판매가와 옵션가를 기준으로 부과됩니다. 유료배송을 설정하면 선결제 배송비에 3.3%가 별도로 붙고, 외부 채널 유입 시 제휴수수료 2%, 전월 구매확정액 500만원 이상이면 월 77,000원의 서버이용료가 추가됩니다. 카테고리만 고르면 나머지가 자동 계산됩니다.',
        cats: ['패션의류 – 13%', '홈·키친·인테리어 – 13%', '가공식품·건강식품 – 13%', '디지털·가전 – 9%', '뷰티·화장품 – 13%', '스포츠·레저 – 13%', '도서·음반 – 15%', '출산·유아·완구 – 13%', '자동차용품 – 13%', '시계·주얼리 – 13%', '가방·잡화 – 13%', '기타 (생활·문구·반려동물) – 13%', '신선식품 – 12%', '노트북·모니터·TV·냉장고·세탁기 – 7%', '바디·헤어·세제 – 11%', '화장지·물티슈·생리대 – 9%', '기저귀·분유·쌀 – 7%', '건강측정·안마·찜질용품 – 9%'],
        f: { shipFee: '배송비 수수료 % (유료배송)', aff: '제휴수수료 % (외부 유입)', svc: '서버이용료' },
        o: { svc0: '해당 없음 (전월 구매확정 500만원 미만)', svc1: '적용 (월 77,000원, VAT 포함)' },
        fee: { commission: '판매수수료', shipFee: '배송비 수수료', aff: '제휴수수료', svc: '서버이용료 (주문당 배분)', vatBack: '돌려받는 부가세 (매입세액공제)' },
        notes: ['카테고리 요율은 부가세가 포함된 값입니다. 같은 카테고리 안에서도 세부 분류에 따라 다를 수 있습니다. 식기·조리기구·저장용기를 7%로 정리한 자료도 있으니 셀러오피스의 서비스이용료 안내에서 내 상품의 분류를 확인하고, 다르면 판매수수료 칸을 그 숫자로 바꾸세요.', '정산 금액은 돌려받는 부가세(매입세액공제)를 더한 값입니다. 마켓에서 실제로 입금되는 금액은 상세 설정의 부가세 처리를 "공제 불가"로 바꾸면 나옵니다.', '판매수수료 기준은 할인 전 판매가 + 옵션가입니다. 배송비에는 별도로 3.3%(VAT 포함)가 부과됩니다.', '네이버·다음 등 외부 채널을 통해 유입된 주문에는 제휴수수료 2%(VAT 포함)가 추가됩니다.', '전월 구매확정 금액이 500만원 이상이면 월 77,000원(VAT 포함)의 서버이용료가 부과됩니다.', '쿠폰 할인 진행 시 할인액의 일부를 셀러가 부담합니다. 해당 금액은 기타 비용 칸에 반영하세요.', '신규 셀러는 1년간 고정 수수료 프로모션이 적용될 수 있습니다.'],
        faq: [{ q: '11번가 판매수수료는 몇 %인가요?', a: '대부분 13%입니다(부가세 포함). 패션·뷰티·생활용품·가구·가공식품·스포츠·유아용품이 모두 13%이고, 신선식품 12%, 바디·헤어·세제 11%, 가전·휴대폰 9%, 노트북·TV·냉장고·세탁기 7%, 도서·음반 15%입니다. 세부 분류마다 다를 수 있으니 정확한 요율은 셀러오피스 카테고리별 수수료 안내에서 확인하세요.' },
          { q: '수수료는 할인 전 가격 기준인가요?', a: '네. 11번가는 할인 전 판매가와 옵션가를 기준으로 판매수수료를 부과합니다. 쿠폰 할인을 진행하면 할인액의 일부를 셀러가 별도로 부담하게 됩니다.' },
          { q: '배송비에도 수수료가 붙나요?', a: '유료배송으로 설정한 경우 선결제 배송비에 3.3%(VAT 포함)의 배송비 수수료가 부과됩니다. 무료배송이면 이 항목은 발생하지 않습니다.' },
          { q: '서버이용료는 언제 내나요?', a: '전월 구매확정 금액이 500만원 이상인 셀러에게 월 77,000원(VAT 포함)이 부과됩니다. 계산기는 이 금액을 월 주문 수로 나눠 주문 1건당 부담으로 보여줍니다.' }] },
      en: { title: '11st Fee Calculator 2026 – Korea Seller Commission, Margin', desc: 'Free 11st (Korea) seller fee calculator: 7–15 % category commission (mostly 13 %), 3.3 % paid-shipping fee, affiliate and server fees, payout, profit and margin.', h1: '11st Fee Calculator (2026)', intro: '11st charges 13 % in most categories, with exceptions such as 9 % for electronics and 15 % for books, VAT included. The commission is calculated on the pre-discount price plus option price. Paid shipping adds a separate 3.3 % fee, orders arriving from external channels add a 2 % affiliate fee, and sellers with over ₩5M in confirmed purchases last month pay a ₩77,000 monthly server fee. Pick a category and the rest is filled in.',
        cats: ['Fashion & clothing – 13 %', 'Home, kitchen & interior – 13 %', 'Processed & health food – 13 %', 'Digital & appliances – 9 %', 'Beauty & cosmetics – 13 %', 'Sports & leisure – 13 %', 'Books & music – 15 %', 'Baby, kids & toys – 13 %', 'Car accessories – 13 %', 'Watches & jewellery – 13 %', 'Bags & accessories – 13 %', 'Other (household, stationery, pets) – 13 %', 'Fresh food – 12 %', 'Laptops, monitors, TVs, fridges, washers – 7 %', 'Body care, hair care & detergent – 11 %', 'Tissue, wet wipes & sanitary pads – 9 %', 'Diapers, formula & rice – 7 %', 'Health monitors, massage & heat therapy – 9 %'],
        f: { shipFee: 'Shipping fee % (paid shipping)', aff: 'Affiliate fee % (external traffic)', svc: 'Server fee' },
        o: { svc0: 'Not applicable (under ₩5M confirmed last month)', svc1: 'Applies (₩77,000/month, VAT incl.)' },
        fee: { commission: 'Sales commission', shipFee: 'Shipping fee', aff: 'Affiliate fee', svc: 'Server fee (spread per order)', vatBack: 'VAT on fees reclaimed' },
        notes: ['Category rates include VAT and can differ by subcategory. Check yours in Seller Office and overwrite the commission if it differs.', 'Payout here includes the VAT on fees you reclaim. For the amount the marketplace actually transfers, switch VAT status to “Not VAT registered” in the advanced settings.', 'The commission base is the pre-discount price plus option price. Shipping is charged separately at 3.3 % (VAT included).', 'Orders that arrive through external channels such as Naver or Daum add a 2 % affiliate fee (VAT included).', 'Sellers with confirmed purchases above ₩5M in the previous month pay a ₩77,000 monthly server fee (VAT included).', 'When you run coupon promotions you carry part of the discount. Put that amount in the other-costs field.', 'New sellers may get a fixed promotional rate for their first year.'],
        faq: [{ q: 'What is the 11st sales commission?', a: '13 % in most categories, VAT included: fashion, beauty, household, furniture, processed food, sports and baby products. Fresh food is 12 %, body and hair care 11 %, electronics and phones 9 %, laptops, TVs, fridges and washers 7 %, books and music 15 %. Check Seller Office for the exact rate on your category.' },
          { q: 'Is the fee based on the price before discounts?', a: 'Yes. 11st charges commission on the pre-discount price plus option price. If you run a coupon promotion you separately carry part of the discount.' },
          { q: 'Is shipping charged a fee?', a: 'If you set paid shipping, the prepaid shipping amount is charged a 3.3 % fee (VAT included). Free shipping means no such fee.' },
          { q: 'When does the server fee apply?', a: 'To sellers whose confirmed purchases exceeded ₩5M in the previous month: ₩77,000 per month, VAT included. The calculator divides it across your monthly orders.' }] }
    }
  });
})(typeof window !== 'undefined' ? window : global);
