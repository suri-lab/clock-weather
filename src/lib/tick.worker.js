// 숨겨진 탭에서도 늦어지지 않도록 별도 스레드에서 신호를 보낸다.
setInterval(() => postMessage(null), 200);
