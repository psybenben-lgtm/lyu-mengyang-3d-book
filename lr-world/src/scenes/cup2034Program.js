// One spread per final. Keep the physical calendar, score and primary cue in sync.
export const programme = [
  {
    year:2021, edition:'首届', title:['小将红队','夺冠'], score:'4 : 1', label:'决赛',
    cue:'点我看进球', tint:'#b9543f',
    actions:[['ball','goal'],['one','mvp'],['cup','shine']],
    poses:[[-2.09,1.57,.70],[1.04,.45,-.59]], ball:[-.97,1.18],
  },{
    year:2022, edition:'第二届', title:['点球大战','获亚军'], score:'3 : 5', label:'点球',
    cue:'点我看点球大战', tint:'#42758b',
    actions:[['ball','penalties'],['one','salute'],['board','scores']],
    poses:[[-1.34,1.62,.77],[1.95,.68,-.78]], ball:[0,.86],
  },{
    year:2023, edition:'第三届', title:['小将逆转','夺冠'], score:'2 : 1', label:'决赛',
    cue:'看扳平进球', tint:'#b5483e',
    actions:[['one','equalise'],['two','winner'],['cup','lift']],
    poses:[[-1.86,1.34,.48],[.89,1.00,-.4]], ball:[-.87,1.15],
  },{
    year:2024, edition:'第四届', title:['决赛观众','破万'], score:'1万+', label:'现场观众',
    cue:'点我掀起人浪', tint:'#347b83',
    actions:[['crowd','wave'],['medal','bronze'],['board','info']],
    poses:[[-1.12,1.16,-.33],[.72,.58,.53]],
  },{
    year:2025, edition:'第五届', title:['混编 A 队','夺冠'], score:'5 : 0', label:'决赛',
    cue:'点我看五球集锦', tint:'#347365',
    actions:[['ball','highlights'],['one','coach'],['cup','teamLift']],
    poses:[[-2.60,.30,.64],[-1.43,1.57,.89],[1.22,.22,-.40]], ball:[-.36,1.13],
  },{
    year:2026, edition:'第六届', title:['三万人到场','助威'], score:'3万+', label:'现场观众',
    cue:'点我举起季军杯', tint:'#725582',
    actions:[['rome','romeLift'],['one','message'],['crowd','roar']],
    poses:[[-1.18,1.21,.25],[1.26,1.22,-.25]],
  },
];