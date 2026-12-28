import React from 'react';
import { MachinePlayer } from './ExpressionMachine';
import { upperStates, upperPeriods, upperShots, upperShotDrawing, upperTransport } from './machinePlayback2';

const zh=new URLSearchParams(location.search).get('lang')!=='en';
const names=zh ? {face:'五官待机',coil:'卷写线形'} : {face:'Face idle',coil:'Coil'};
const links=zh ? {face:'闭眼 · 起笔',coil:'收圈 · 蹙眉'} : {face:'Blink & write',coil:'Catch & frown'};

export function ExpressionMachine2() {
  return <MachinePlayer upper states={upperStates} periods={upperPeriods} shots={upperShots}
    transport={upperTransport} shotDrawing={upperShotDrawing} names={names} links={links}/>;
}
