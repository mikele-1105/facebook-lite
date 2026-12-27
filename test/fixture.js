(() => {
  'use strict';
  const icons = {
    search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
    home:'M2 11L12 3l10 8M5 10v11h5v-7h4v7h5V10',
    play:'M3 4h18v16H3zM10 9l5 3-5 3z',
    store:'M4 11v10h16V11M2 9l2-6h16l2 6Q19 15 15 10Q12 14 9 10Q4 14 2 9ZM10 21v-6h4v6',
    people:'M12 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M1 20q1-10 14 0zM16 5q6 3 0 7M17 15q5 1 5 5h-4',
    grid:'M4 4h5v5H4zM15 4h5v5h-5zM4 15h5v5H4zM15 15h5v5h-5z',
    message:'M6 19l-1 3 5-2C22 23 26 3 12 3 1 3-1 14 6 19ZM7 14l4-5 3 3 3-2',
    bell:'M4 17h16l-2-4V9a6 6 0 0 0-12 0v4zM10 20q2 3 4 0',
    close:'M5 5l14 14M19 5L5 19',
    like:'M3 10h4v11H3zM7 11l4-5 1-4q4 0 2 7h5q3 0 2 3l-2 7q-1 2-4 2H7',
    comment:'M4 21l2-4C-1 11 4 3 12 3s13 8 7 14q-3 3-9 2z',
    share:'M3 20q3-7 11-6v5l8-8-8-8v5Q3 8 3 20Z',
    save:'M5 3h14v18l-7-4-7 4z',
    more:'M5 12h.5M12 12h.5M19 12h.5',
    public:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M3 12h18M12 3q8 9 0 18-8-9 0-18'
  };
  function node(tag, cls, text) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text) el.textContent = text;
    return el;
  }
  function svg(tag, props) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key, value] of Object.entries(props)) el.setAttribute(key, value);
    return el;
  }
  function icon(name) {
    const el = svg('svg', {viewBox:'0 0 24 24',class:'icon','aria-hidden':true});
    el.append(svg('path',{ d:icons[name], 'stroke-width':name==='more' ? 3.5 : 1.8 }));
    return el;
  }
  function action(cls, label, image) {
    const button = node('button', cls, label);
    button.setAttribute('aria-label', label);
    if (image) button.prepend(icon(image));
    return button;
  }
  const people = [
    ['Mây Đi Lạc','ML','#157776'], ['Góc Ban Công','GB','#397655'], ['Mực Tím','MT','#80519b'],
    ['Đảo Bếp','ĐB','#b34f43'], ['Nắng Tháng Ba','NB','#b36828'], ['Sóng Xa','SX','#4477aa']
  ];
  function avatar(i, small=false) {
    const [,letters,color] = people[i % people.length];
    const el = node('span','avatar' + (small ? ' tiny' : ''),letters);
    el.style.background = color;
    return el;
  }
  function scene(i) {
    const palette = [
      ['#ffd6a1','#e39069','#895871','#537f8f','#214459'],
      ['#b1e1f1','#81bfb4','#478e86','#3d91a6','#194353'],
      ['#e4cffb','#9487d2','#635697','#829ed0','#302d59'],
      ['#f4c4b6','#da8178','#995e72','#bb7289','#552f4f'],
      ['#f7e9a1','#aac570','#568765','#63a698','#174443']
    ];
    const [sky, far, near, water, dark] = palette[i % palette.length];
    const art = svg('svg',{class:'scene',viewBox:'0 0 780 400',preserveAspectRatio:'xMidYMid slice',role:'img','aria-label':'Minh họa phong cảnh hồ trên núi'});
    const path = (fill,d) => art.append(svg('path',{fill,d}));
    const cx = 330 + (i%3)*70;
    path(sky,'M0 0H780V400H0Z');
    art.append(svg('circle',{cx,cy:113,r:49,fill:'#fff6ce'}));
    path('#ffffff8c','M40 95q8-17 35-15q20-35 51-11q21-5 43 12h46l19 14ZM510 71q31-17 44-6q20-34 51-8q23-4 50 14Z');
    path(far,'M0 166L109 93L243 174L292 143L325 159L436 83L532 154L637 96L780 159V300H0Z');
    path('#fff0d2','M379 122L436 83L480 116L438 101L427 120L419 107Z');
    path(near,'M0 105Q78 133 185 169T408 224Q548 164 586 155T780 97V252H0Z');
    path(water,'M0 229H780V400H0Z');
    for (let j=0;j<10;j++) {
      const x = cx-50+j%4*16;
      path('#fff6ce88','M'+x+' '+(234+j*9)+'h'+(72-j*4)+'l-9 3h-66Z');
    }
    path(dark,'M0 195L132 238L267 256L0 263ZM780 181L591 231L506 241L780 250Z');
    path('#fff6ce','M450 297l22-61v61ZM479 247l18 50h-18Z');
    path(dark,'M438 301h66l-10 10h-45ZM473 230h3v74h-3Z');
    path(dark,'M0 296Q182 343 234 330L382 362Q492 345 574 333L780 266V400H0Z');
    for (const [x,y,h] of [[48,162,191],[101,218,141],[159,255,90],[233,280,82],[576,261,97],[615,223,134],[671,175,183],[726,116,236]]) {
      art.append(svg('path',{fill:dark,transform:'translate('+x+' '+y+') scale('+(h/100)+')',d:'M0 0L-20 45L-10 41L-28 73L-15 68L-34 100H34L15 68L28 73L10 41L20 45Z'}));
    }
    path(dark,'M223 64q11-6 20 1q7-12 19-9q-12 2-18 15q-9-8-21-7M268 78q6-4 12 1q5-8 12-6q-9 4-11 11q-7-6-13-6');
    return art;
  }
  const texts = [
    'Mặt hồ lúc sáu giờ sáng. Chỉ có tiếng gió, vài chiếc thuyền và cả một ngày dài phía trước.\nBạn thích ngắm bình minh ở đâu nhất?',
    'Góc nhỏ dành cho những ai thích trồng cây. Cuối tuần này mình đổi hạt giống húng quế lấy vài nhánh bạc hà, có bạn nào tham gia cùng không?',
    'Mở cửa từ sáng sớm. Mời bạn ghé thử bộ sưu tập mới của tiệm.',
    'Một vài nét ký họa trên đường về nhà. Mọi người thường mang loại sổ nào khi đi xa?',
    'Công thức mứt cam hôm nay có thêm chút gừng. Để qua một đêm rồi ăn với bánh mì nướng thì vừa ngon.',
    'Vừa đọc xong một cuốn sách hay. Gợi ý cho mình một tựa sách mà bạn có thể đọc lại nhiều lần nhé!'
  ];
  const shelves = {
    3:['Reels','Xem'],4:['Những người bạn có thể biết','Thêm bạn bè'],
    5:['Marketplace','Xem'],6:['Nhóm gợi ý','Tham gia'],7:['Trang gợi ý','Theo dõi']
  };
  function shelf(post, i) {
    const [title,label] = shelves[i];
    post.classList.add('cards');
    post.setAttribute('aria-label', title);
    const cards = node('div','row');
    for (let j=0;j<3;j++) {
      const card = node('div','mini');
      card.append(scene(i+j),node('h3','',people[(i+j)%people.length][0]),action('join',label));
      cards.append(card);
    }
    post.append(node('h2','',title),cards);
  }
  function thread(i) {
    const region = node('div','thread');
    region.setAttribute('role','region');
    region.setAttribute('aria-label','Bình luận');
    region.id = 'thread-'+i;
    region.hidden = true;
    const line = node('div','row');
    const body = node('div','grow');
    const bubble = node('div','bubble');
    bubble.append(node('strong','',people[(i+2)%people.length][0]),node('p','','Hẹn lần sau đi cùng nhé!'));
    body.append(bubble,action('reply','Phản hồi'));
    line.append(avatar(i+2,true),body);
    const entry = node('div','row');
    const draft = node('div','draft grow pill');
    draft.setAttribute('role','textbox');
    draft.setAttribute('aria-label','Viết bình luận');
    draft.contentEditable = 'true';
    draft.dataset.placeholder = 'Viết bình luận…';
    entry.append(avatar(0,true),draft,action('gif-picker','GIF'),action('sticker-picker','Nhãn dán'));
    region.append(line,entry);
    return region;
  }
  function postBody(post, i) {
    const bar = node('div','row byline');
    const profile = node('div','grow');
    const stamp = node('small');
    if (i===2) {
      const ad = node('a','','Được tài trợ');
      ad.setAttribute('aria-label','Được tài trợ');
      ad.href = '#sponsor';
      stamp.append(ad);
    } else stamp.append((i+2)+' phút');
    if (i===1) stamp.append(' · Gợi ý cho bạn');
    stamp.append(' · ',icon('public'));
    profile.append(node('h3','',people[i%people.length][0]),stamp);
    const more = action('more','','more');
    more.setAttribute('aria-label','Hành động cho bài viết');
    bar.append(avatar(i),profile,more);
    const message = node('p','prose',texts[i%texts.length]);
    message.dataset.adPreview='message';
    post.append(bar,message);
    if (i===8) {
      const gif=node('img','media');
      gif.alt = 'GIF minh họa';
      gif.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAHKuwf///ywAAAAAAQABAAACAUwAOw==';
      post.append(gif);
    } else if (i===9) {
      const video=node('video','media');
      video.muted = true;
      video.autoplay = true;
      video.preload='auto';
      video.controls = true;
      video.poster='data:image/svg+xml,'+encodeURIComponent(new XMLSerializer().serializeToString(scene(4)));
      post.append(video);
    } else if (i%3===0) post.append(scene(i));
    const stats = node('div','row stats');
    stats.append(node('span','badge','✓'),node('span','badge','♥'),node('span','grow',String(128+i)),node('span','',12+i+' bình luận · 4 lượt chia sẻ'));
    const actions = node('div','row actions');
    const like = action('like','Thích','like');
    like.setAttribute('aria-pressed','false');
    const comment = action('comment-toggle','Bình luận','comment');
    comment.setAttribute('aria-expanded','false');
    comment.setAttribute('aria-controls','thread-'+i);
    const share = action('share','Chia sẻ','share');
    share.setAttribute('aria-expanded','false');
    actions.append(like,comment,share);
    post.append(stats,actions,thread(i));
  }
  const feed = document.querySelector('#feed');
  function add(n) {
    const fragment = document.createDocumentFragment();
    let i = feed.childElementCount;
    for (const end=i+n; i<end; i++) {
      const slot=node('div','slot');
      slot.dataset.index=i;
      const post=node('div','paper');
      post.setAttribute('role','article');
      post.setAttribute('aria-posinset',i+1);
      if (shelves[i]) shelf(post,i);
      else postBody(post,i);
      slot.append(post);
      fragment.append(slot);
    }
    feed.append(fragment);
  }
  for (const el of document.querySelectorAll('[data-icon]')) el.prepend(icon(el.dataset.icon));
  for (let i=0;i<5;i++) {
    const story = node('button','story');
    story.append(scene(i+1),avatar(i),node('span','caption',people[i][0]));
    document.querySelector('#stories').append(story);
  }
  document.addEventListener('click', event => {
    const button=event.target.closest('button');
    if (!button) return;
    const chat=document.querySelector('#chat');
    if (button.matches('[aria-controls=chat]')) chat.hidden=!chat.hidden;
    if (button.matches('#chat button')) chat.hidden=true;
    const post = button.closest('[role=article]');
    if (!post) return;
    if (button.matches('.like')) button.setAttribute('aria-pressed',button.getAttribute('aria-pressed')!=='true');
    if (button.matches('.comment-toggle')) {
      const region=post.querySelector('.thread');
      region.hidden=!region.hidden;
      button.setAttribute('aria-expanded',!region.hidden);
      if (!region.hidden) region.querySelector('.draft').focus();
    }
    if (button.matches('.reply')) post.querySelector('.draft').focus();
    if (button.matches('.share')) {
      const existing = post.querySelector('[role=menu]');
      if (existing) existing.remove();
      else {
        const menu = node('div','row');
        menu.setAttribute('role','menu');
        menu.append(action('send','Gửi qua Messenger'),action('copy','Sao chép liên kết'));
        post.append(menu);
      }
      button.setAttribute('aria-expanded',!existing);
    }
  });
  window.fixture = {add,route:path=>history.pushState({},'',path)};
  add(20);
})();
