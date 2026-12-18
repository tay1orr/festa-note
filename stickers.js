// 스티커 갈래. 만들기/스티커받기.py 가 만든다.
// g01 ~ g30 은 GPT 로 그린 것(그림/스티커/의뢰서.md), 나머지는 Microsoft Fluent Emoji 3D · MIT License · @lobehub/fluent-emoji-3d 1.1.0
export const TABS = [
  ['우리 스티커', 'g01 g02 g03 g04 g05 g06 g07 g08 g09 g10 g11 g12 g25 g26 g27 g28 g29 g30'],
  ['글자', 'g13 g14 g15 g16 g17 g18 g19 g20 g21 g22 g23 g24'],
  ['크리스마스', '1f384 1f385 1f936 26c4 2603-fe0f 2744-fe0f 1f98c 1f6f7 1f514 1f381 1f380 1f9e3 1f9e4 1f9e6 1f56f-fe0f 1f31f 2b50 2728 1f332 1f328-fe0f 26f8-fe0f 1f3bf 1f36a 1f95b 2615 1f9c1 1f36b 1f36c 1f36d 1f9f8 1fa85 1f3e0'],
  ['응원', '1f44f 1f64c 1f44d 1f44a 270a 270c-fe0f 1f91f 1f918 1f919 1f44c 1faf0 1faf6 1f91d 1f4aa 1f64f 1f4af 1f3c6 1f947 1f3c5 1f396-fe0f 1f451 1f4e3 1f389 1f38a 1f388 1f525 26a1 1f4a5 1f4ab 1f680 1f490 2764-fe0f 1f9e1 1f49b 1f49a 1f499 1f49c 1fa77 1fa75 1f90d 1f5a4 1f496 1f49d 1f497 1f495 1f498 2764-fe0f-200d-1f525 1f48c'],
  ['얼굴', '1f600 1f601 1f602 1f923 1f60a 1f970 1f60d 1f929 1f618 1f60b 1f60e 1f979 1f62d 1f624 1f92f 1f631 1f973 1f917 1fae1 1fae0 1f914 1f92b 1f634 1f97a 1f60f 1f643 1f607 1f913 1f9d0 1f920 1f921 1f47b 1f47d 1f916 1f47e 1f440 1f63a 1f63b 1f640'],
  ['동물', '1f436 1f431 1f430 1f439 1f43b 1f43b-200d-2744-fe0f 1f43c 1f428 1f42f 1f981 1f42e 1f437 1f438 1f435 1f414 1f427 1f425 1f986 1f989 1f984 1f41d 1f98b 1f422 1f42c 1f433 1f419 1f996 1f995 1f994 1f43f-fe0f 1f99d 1f9a5'],
  ['먹을것', '1f354 1f35f 1f355 1f32d 1f357 1f35c 1f359 1f35a 1f371 1f363 1f364 1f95f 1f361 1f362 1f373 1f95e 1f9c7 1f370 1f382 1f369 1f366 1f367 1f9cb 1f964 1f353 1f352 1f34e 1f34a 1f349 1f351 1f951 1f37f'],
  ['물건', '1f4bb 2328-fe0f 1f5b1-fe0f 1f3ae 1f579-fe0f 1f9e0 1f4a1 1f50c 1f50b 1f3a8 1f58c-fe0f 1f58d-fe0f 270f-fe0f 1f4f8 1f3ac 1f3a7 1f3a4 1f3b8 1f3b9 1f941 1f3b2 1f9e9 1f3af 26bd 1f3c0 1f3a1 1f3a2 1f3a0 1f3aa 1f6f8 1f308 2600-fe0f 1f319 1f338 1f339 1f33b 1f340 1f48e 1f4ac 1f4ad 2757 2753 2705'],
].map(([name, v]) => ({ name, list: v.split(' ').filter(Boolean) }));
export const STICKERS = new Set(TABS.flatMap(t => t.list));
