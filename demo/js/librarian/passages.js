// 서버가 없을 때 쓰는 감정 단어 규칙, 작품 구절, 책 고르기
// mood rules (demo): drop look-alike words, count matches per mood, and treat "안 좋아" style negation as a tired heart
const moodOf=text=>{const t=text.replace(/잠깐|잠시|잠깐만|밤길|밤 산책|밤산책|좋은 책|좋은 문장|좋은 글/g,' ');
 const neg=/(안\s?좋|좋지\s?않|안\s?행복|행복하지\s?않|별로|싫|나빠|나쁘|짜증|속상|화나|화가)/.test(t);
 let best=null,bs=0;replies.forEach(x=>{const n=x.k.filter(k=>t.includes(k)).length;if(n>bs){bs=n;best=x}});
 if(neg&&(!best||best.sweet))best=replies[2];return best||replies[replies.length-1]};
const SWEET={spring:'벚꽃 밀크티',summer:'팥빙수',autumn:'군고구마 라테',winter:'시나몬 핫초코'};
const replies=[
 {k:['생각','복잡','고민','머리','정리','걱정','불안','막막','집중'],say:'물소리 다리를 지나왔으니 이 책이 어울려요.',q:'흐르는 물은 같은 자리에 머물지 않아서 맑다.',book:'물가에서 쓴 편지',drink:'레몬밤 허브티',st:3,kind:'poem',author:'고요서가 엮음',coll:'물가에서 쓴 편지',pub:'고요서가',year:2026,
  full:'흐르는 물은\n같은 자리에 머물지 않아서 맑다.\n\n어제의 걱정을 돌 하나에 얹어\n물가에 내려놓고 왔어요.\n\n물은 그것을 데려가지도\n돌려주지도 않고\n그저 곁을 지나가며\n조금씩 모서리를 닳게 했어요.\n\n그러니 당신도\n오늘은 흘러가는 쪽에 서 보세요.\n맑아지는 건 애쓰지 않아도\n물이 먼저 알고 있으니까요.'},
 {k:['잠','밤','새벽','불면','외로','쓸쓸','허전'],say:'잠이 오지 않는 밤엔 작은 창이 있는 책 오두막의 책이 좋겠어요.',q:'작은 창 하나만 있어도 마음은 멀리 간다.',book:'혼자 있는 방의 온도',drink:'캐모마일 꿀 라테',st:4,kind:'essay',author:'고요서가 엮음',coll:'혼자 있는 방의 온도',pub:'고요서가',year:2026},
 {k:['지쳤','지쳐','지친','피곤','힘들','힘드','우울','슬프','슬퍼','무기력','번아웃'],say:'큰 나무 아래에서 쉬듯 읽을 수 있는 책이에요.',q:'오래된 나무는 아무것도 묻지 않고 그늘을 내어 준다.',book:'그늘이 되어 주는 문장들',drink:'따뜻한 보리 라테',st:2,kind:'essay',author:'고요서가 엮음',coll:'그늘이 되어 주는 문장들',pub:'고요서가',year:2026},
 {k:['달콤','달달','설레','설렘','기쁘','기뻐','행복','좋아','좋은','신나','신난','즐거','사랑','두근','포근','따뜻'],sh:3,sweet:1,say:'기분 좋은 날이네요. 그 마음을 오래 간직할 수 있는 책을 골라 왔어요.',q:'천천히 걷는 사람에게만 보이는 길이 있다.',book:'느린 걸음의 지도',drink:'',st:0,kind:'novel',author:'고요서가 엮음',coll:'느린 걸음의 지도',pub:'고요서가',year:2026},
 {k:[],say:'오늘 마음을 한마디로 더 들려주면 꼭 맞게 고를 수 있어요. 우선 천천히 걷기 좋은 책을 골라 왔어요.',q:'천천히 걷는 사람에게만 보이는 길이 있다.',book:'느린 걸음의 지도',drink:'숲 향 녹차',st:0,kind:'novel',author:'고요서가 엮음',coll:'느린 걸음의 지도',pub:'고요서가',year:2026}];
// classic works now in the public domain (authors who died before 1963); modern spelling, to be checked against first editions before launch
const CLASSICS=[
 {m:0,book:'육사시집',work:'청포도',kind:'poem',author:'이육사',coll:'육사시집',pub:'서울출판사',year:1946,say:'막막한 마음엔 기다림이 익어 가는 시를 골라 왔어요. 바라는 손님은 꼭 찾아온대요.',q:'내 고장 칠월은 청포도가 익어 가는 시절',
  full:POEMS['청포도'].full},
 {m:1,book:'진달래꽃',work:'진달래꽃',kind:'poem',author:'김소월',coll:'진달래꽃',pub:'매문사',year:1925,say:'허전한 마음을 다정하게 보내 주는 시예요. 오늘은 그 마음 곁에 오래 앉아 있어도 괜찮아요.',q:'가시는 걸음걸음 놓인 그 꽃을 사뿐히 즈려밟고 가시옵소서',
  full:'나 보기가 역겨워\n가실 때에는\n말없이 고이 보내 드리우리다\n\n영변에 약산\n진달래꽃\n아름 따다 가실 길에 뿌리우리다\n\n가시는 걸음걸음\n놓인 그 꽃을\n사뿐히 즈려밟고 가시옵소서\n\n나 보기가 역겨워\n가실 때에는\n죽어도 아니 눈물 흘리우리다'},
 {m:1,book:'님의 침묵',work:'님의 침묵',kind:'poem',author:'한용운',coll:'님의 침묵',pub:'회동서관',year:1926,say:'떠나보낸 마음이 쓸쓸할 때 다시 만날 것을 믿게 해 주는 시예요.',q:'우리는 만날 때에 떠날 것을 염려하는 것과 같이 떠날 때에 다시 만날 것을 믿습니다.',
  full:'님은 갔습니다. 아아 사랑하는 나의 님은 갔습니다.\n푸른 산빛을 깨치고 단풍나무 숲을 향하여 난 작은 길을 걸어서 차마 떨치고 갔습니다.\n황금의 꽃같이 굳고 빛나던 옛 맹세는 차디찬 티끌이 되어서 한숨의 미풍에 날아갔습니다.\n날카로운 첫 키스의 추억은 나의 운명의 지침을 돌려놓고 뒷걸음쳐서 사라졌습니다.\n나는 향기로운 님의 말소리에 귀먹고 꽃다운 님의 얼굴에 눈멀었습니다.\n사랑도 사람의 일이라 만날 때에 미리 떠날 것을 염려하고 경계하지 아니한 것은 아니지만, 이별은 뜻밖의 일이 되고 놀란 가슴은 새로운 슬픔에 터집니다.\n그러나 이별을 쓸데없는 눈물의 원천을 만들고 마는 것은 스스로 사랑을 깨치는 것인 줄 아는 까닭에, 걷잡을 수 없는 슬픔의 힘을 옮겨서 새 희망의 정수박이에 들어부었습니다.\n우리는 만날 때에 떠날 것을 염려하는 것과 같이 떠날 때에 다시 만날 것을 믿습니다.\n아아 님은 갔지마는 나는 님을 보내지 아니하였습니다.\n제 곡조를 못 이기는 사랑의 노래는 님의 침묵을 휩싸고 돕니다.'},
 {m:2,book:'하늘과 바람과 별과 시',work:'서시',kind:'poem',author:'윤동주',coll:'하늘과 바람과 별과 시',pub:'정음사',year:1948,say:'스스로에게 너무 엄격했던 날엔 이 시가 곁에 있어 줄 거예요. 별을 노래하는 마음으로요.',q:'별을 노래하는 마음으로 모든 죽어 가는 것을 사랑해야지',
  full:'죽는 날까지 하늘을 우러러\n한 점 부끄럼이 없기를,\n잎새에 이는 바람에도\n나는 괴로워했다.\n별을 노래하는 마음으로\n모든 죽어 가는 것을 사랑해야지\n그리고 나한테 주어진 길을\n걸어가야겠다.\n\n오늘 밤에도 별이 바람에 스치운다.'},
 {m:2,book:'날개',work:'날개',kind:'novel',author:'이상',coll:'조광 1936년 9월호',pub:'조선일보사',year:1936,say:'답답하고 기운이 없을 때, 다시 날아 보자고 말하는 이야기예요.',q:'날개야 다시 돋아라. 날자. 날자. 날자. 한 번만 더 날자꾸나.'},
 {m:3,book:'정지용 시집',work:'향수',kind:'poem',author:'정지용',coll:'정지용 시집',pub:'시문학사',year:1935,say:'포근한 날엔 마음속 고향 풍경이 펼쳐지는 시가 잘 어울려요.',q:'그곳이 차마 꿈엔들 잊힐리야.',
  full:POEMS['향수'].full},
 {m:3,book:'동백꽃',work:'동백꽃',kind:'novel',author:'김유정',coll:'조광 1936년 5월호',pub:'조선일보사',year:1936,say:'설레는 날엔 풋풋한 첫 마음이 터지는 이야기가 좋아요. 마지막 장면이 참 향긋해요.',q:'알싸한, 그리고 향긋한 그 냄새에 나는 땅이 꺼지는 듯이 온 정신이 고만 아찔하였다.'}];
// passages from the owner's own book, 이란 『사랑에 관한 6가지 단상』 (퍼플, 2023); passages only, never the full text, and no scene that shows self-harm
const OWN_P=[
 {m:0,work:'아버지, 그리고',say:'마음이 복잡할 땐 답을 서두르지 않아도 돼요. 주인장 이란 작가님의 소설 한 대목을 건네 드릴게요.',q:'사랑은 왜 하는 것일까? 답을 찾기 보다는 천천히 음미하고 싶다. 한 잔의 얼 그레이처럼.',dk:'얼그레이',para:'하지만 간극이 큰 베토벤의 <운명>보다는 잔잔한 모차르트의 <세레나데>가 더 일상에 가깝다. 내 청춘의 어느 한 시절, k에게 미쳐 있었던 시간에 대한 반향으로, 나는 더 단단하게 현실 위를 걸을 수 있다는 것을 깨달았다. 사랑은 나쁘지 않다. 사랑은 하나가 아니다. 딸 아이가 아버지의 밥 그릇 위에 갈치조림을 얹는다. 아이는 아버지가 무엇을 좋아하는 안다. 아버지는 그때 왜 그 어린 여자를 좋아했을까? 사랑은 왜 하는 것일까? 답을 찾기 보다는 천천히 음미하고 싶다. 한 잔의 얼 그레이처럼.'},
 {m:0,work:'회전목마',say:'한 가지로 정리되지 않는 마음도 있어요. 주인장의 소설에 이런 문장이 있어요.',q:'사랑은 선도 악도 아니다. 아니 그 둘 다일 수 있다.',para:'사랑은 선도 악도 아니다. 아니 그 둘 다일 수 있다. 잔인한 A는 나에게 지독한 고독을 남겼다. 사진이나 영상 속 A는 그녀의 그림자일 뿐이다. 더 이상 그녀를 만날 수 없다는 것은 A가 남긴 최악의 선물이었다.'},
 {m:1,work:'너에게',say:'혼자인 밤이라면, 주인장의 소설 속 인물이 쓴 시 한 편을 읽어 드릴게요.',q:'툭 꺼져버린 가로등처럼 / 길은 어두웠다 / 그 길 위로 별자리가 펼쳐졌다 / 혼자인 것은 없다 / 손을 뻗으면 / 무언가 누군가 닿는다',para:'툭 꺼져버린 가로등처럼\n길은 어두웠다\n그 길 위로 별자리가 펼쳐졌다\n혼자인 것은 없다\n손을 뻗으면\n무언가 누군가 닿는다\n그곳에서\n외로움은 운명이 아닌 선택이다\n\nB가 대학교 학보에 쓴 <길>이라는 제목의 시였다. 대개의 사람들은 외로움을 지우기 위해 사람을 만난다. 그리고 그 가운데 다시 외로움을 느낀다. 다시 혼자 있게 되면 또 다른 누군가를 찾는다.'},
 {m:1,work:'꽃',say:'외로운 마음을 혼자 걸어가는 사람의 문장이에요. 주인장의 소설에서 골랐어요.',q:'외로움을 밀어내며. 내가 가는 길을 바라보며.',para:'참고 잘라내고 냉정해야 하는 법만 배운 내 삶의 전혀 다른 패턴이 들어왔고, 그것은 D였다. 여행용 캐리어에서 일기장을 꺼내 든다. 창 밖의 구름을 바라보며, 앞으로 친구가 되어 줄 빈 공간들을 바라본다. 나는 그 공간을 채워 나가며 나 자신과 대화할 것이다. 외로움을 밀어내며. 내가 가는 길을 바라보며.'},
 {m:2,work:'화장',say:'무언가를 내려놓아야 하는 날도 있지요. 주인장의 소설 속 한 장면이에요.',q:'살갗을 파고드는 겨울 바람을 따라 옷자락이 흩날린다. 이별의 시작이다.',para:'TV를 끈다. 한강의 다리들은 차량의 불빛과 함께 밝게 빛난다. 그의 만류에도 불구하고, 나는 한강이 보이는 집을 택했다. 이 집을 포기하겠어요. 또 무엇을 내놓아야 할까. 그에게서 떠나기 위해. 살갗을 파고드는 겨울 바람을 따라 옷자락이 흩날린다. 이별의 시작이다.'},
 {m:2,work:'꽃',say:'지친 날엔 이 문장이 조금 기대어 쉴 자리가 되어 줄 거예요.',q:'맑은 날씨처럼 비바람 가득한 날씨도 어느 순간 찾아오는 것이므로.',para:'“꽃가게에서 한 다발의 새로운 꽃을 산다. 이전의 꽃은 버려지고 화병에는 새로운 꽃들이 피어난다. 꽃봉오리는 피어나고 활짝 핀 꽃잎들은 싱싱하다. 창문을 열고 들어오는 바람을 맞는다.” … “꽃이 죽음을 향해가는 시점에서 나는, 새로운 꽃에 대한 기대감을 갖는다. 맑은 날씨처럼 비바람 가득한 날씨도 어느 순간 찾아오는 것이므로. 장미를 바라본다. 꽃잎은 탐스럽다. 아직까지는.”'},
 {m:2,work:'아버지, 그리고',say:'너무 높지도 낮지도 않은 곳에 서고 싶은 날이에요. 주인장의 소설에서 골랐어요.',q:'천국과 지옥 중에 어느 곳을 선택하라고 한다면, 나는 평지라고 답할 것이다.',para:'관계란 씨실과 날실처럼 서로 교차하며 짜이는 직물과 같다. 나의 지난 사랑은 이제 갤러리의 퍼포먼스의 일부가 되어 버렸다. 천국과 지옥 중에 어느 곳을 선택하라고 한다면, 나는 평지라고 답할 것이다. 보다 더 수평선에 가까운 평지.'},
 {m:3,work:'아버지, 그리고',say:'좋은 날이네요. 그 기분에 꼭 맞는 주인장의 문장이 있어요.',q:'아무 날도 아닌 날이 특별해지면 기분이 좋지.',para:'아내는 아이처럼 웃으며 밥으로 그리고 다시 갈치조림으로 젓가락을 서서히 움직였다. 주말에 외식을 하자. 아내가 놀란 듯이 바라보았다. 가만히 무슨 특별한 기념일인지 헤아리는 듯했다. 아무 날도 아닌 날이 특별해지면 기분이 좋지. 기분이 좋으면 또 다른 무언가를 할 힘이 생기고. 그냥 행복하게 잘 살자는 뜻이야. 나는 없는 질문에 학생처럼 답했다. 마치 오래된 마음 속 앙금이 씻겨 나간 듯했다.'},
 {m:3,work:'1+1',say:'설레는 마음엔 끝과 시작이 이어지는 이 장면을 골라 왔어요.',q:'끝과 시작은 마치 뫼비우스의 띠처럼 이어져 있었다.',para:'A가 차에 몸을 싣자 F가 차에 올랐다. 차가 움직이기 시작했다. 노을이 물든 저녁이 빛나고 있었다. 끝과 시작은 마치 뫼비우스의 띠처럼 이어져 있었다. A는 언제까지 F가 자신의 곁에 머물지 알 수 없었다. 하지만 아주 잠시 지금 이 순간 속에 그대로 흘러가고 싶었다.'},
 {m:'d',work:'회전목마',say:'오늘 마음을 한마디로 더 들려주면 꼭 맞게 고를 수 있어요. 우선 천천히 풍경을 바라보는 문장을 골라 왔어요.',q:'천천히 원을 그리며 돌아가는 회전목마. 그 위에 앉아 바라보는 풍경은 새롭게 다가온다.',para:'천천히 원을 그리며 돌아가는 회전목마. 그 위에 앉아 바라보는 풍경은 새롭게 다가온다. 사물은 흔들리고 색은 뒤섞인다. 반짝이는 불빛과 함께. 그 시각적 변화의 흐름을 따라서 기억들이 두서없이 찾아든다.'}];
CLASSICS.push(...OWN_P.map(o=>Object.assign({own:1,kind:'novel',author:'이란',book:'사랑에 관한 6가지 단상',coll:'사랑에 관한 6가지 단상',pub:'퍼플',year:2023,cover:OWN_COVER},o)));
// each mood takes turns: the house book first, then the classics on that shelf
// rain or snow: the shelf still follows the mood, but a passage that holds rain or snow on that shelf comes out first (passage line counts more than the full text)
const WXW={rain:/빗|우산|장마|소나기|비바람|비가 |비는 |비를 |비에 |비 오|비 내|궂은/,snow:/눈이 |눈송이|눈발|눈꽃|눈 내|함박눈|흰 눈|겨울|눈보라/};
const wxPool=pool=>{const re=WXW[WX.k];if(!re)return [];const sc=c=>re.test(c.q||'')?2:re.test([c.full,c.para,c.work].join(' '))?1:0;const top=Math.max(0,...pool.map(sc));return top?pool.filter(c=>sc(c)===top):[]};
// one short weather word added to the reason, within the 150-character rule
const wxSay=s=>{const add=WX.k==='rain'?' 빗소리 들으며 읽기 좋은 책이에요.':WX.k==='snow'?' 눈 내리는 날 천천히 읽기 좋아요.':'';return add&&s&&!/109|빗|비 오|눈 내|눈 오/.test(s)&&(s+add).length<=150?s+add:s};
const bkTurn=Object.assign({},rotGet().bk||{});const shown=new Set(); // passages already handed over: not offered again until the shelf runs out
const pickBook=(r,ri,calm)=>{const dft=r===replies[replies.length-1],key=dft?'d':ri;const all=CLASSICS.filter(c=>dft?(c.m==='d'||c.m===3):c.m===key);if(!all.length)return r;let pool=all.filter(c=>!shown.has(c.q));if(!pool.length){all.forEach(c=>shown.delete(c.q));pool=all}const wp=calm?[]:wxPool(pool);let c;if(wp.length){c=wp[Math.floor(Math.random()*wp.length)]}else{const n=bkTurn[key]=rndNot(pool.length,(bkTurn[key]??-1)%pool.length);rotSet('bk',bkTurn);c=pool[n%pool.length]}shown.add(c.q);return Object.assign({},r,{say:c.say,q:c.q,book:c.book,work:c.work,kind:c.kind,author:c.author,coll:c.coll,pub:c.pub,year:c.year,full:c.full,para:c.para,own:c.own,dk:c.dk,cover:c.cover,sh:ri})};
