/* 消息中心。core、song、picture 三层不直接碰页面，有事只发消息；ui 层负责听消息、改页面。
   所以换界面不用动识别和画面，换画面也不用动界面 */
const bus = {
  fns: {},
  on(name, fn) {
    for (const n of name.split(' ')) (this.fns[n] = this.fns[n] || []).push(fn);
  },
  emit(name, ...a) {
    for (const f of this.fns[name] || []) f(...a);
  }
};
const say = (text, stay, act) =>
  bus.emit('say', text, stay, act); /* 给人看的一句提示，stay 为真时多停一会儿；act 是 [按钮上的字, 点了做什么] */
const job = (text, v = 0) => bus.emit('job', text, v) /* 进度，text 为空表示结束 */,
  jobText = (s, v) => (/MB$/.test(s) ? s : `${s} ${Math.round(v * 100)}%`); /* 已经写了下载多少的，不再写百分比 */
const paint = () => bus.emit('paint'); /* 时间或画面变了，重画一帧 */
const refresh = () => bus.emit('refresh'); /* 项目内容整个变了 */
const flush = () => bus.emit('flush'); /* 要换句子、换页、关网页了：谁手上有没收尾的修改，先收好 */
const refreshState = () => bus.emit('state'); /* 忙不忙、有没有歌，影响按钮能不能点 */
