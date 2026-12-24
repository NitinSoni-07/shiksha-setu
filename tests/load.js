import http from 'k6/http';
import {check,sleep} from 'k6';
import {Rate} from 'k6/metrics';
const failedChecks=new Rate('failed_checks');
const base=__ENV.BASE_URL||'http://localhost:3000';
export const options={
  scenarios:{
    browse:{executor:'ramping-vus',startVUs:0,stages:[
      {duration:'2m',target:1000},
      {duration:'4m',target:5000},
      {duration:'4m',target:10000},
      {duration:'5m',target:10000},
      {duration:'2m',target:0}
    ],gracefulRampDown:'30s'}
  },
  thresholds:{http_req_failed:['rate<0.01'],http_req_duration:['p(95)<1000','p(99)<2500'],failed_checks:['rate<0.01']}
};
export default function(){
  const home=http.get(`${base}/`,{tags:{flow:'homepage'}});
  check(home,{'homepage 200':r=>r.status===200});failedChecks.add(home.status!==200);
  const meta=http.get(`${base}/api/meta`,{tags:{flow:'reference-data'}});
  check(meta,{'reference data 200':r=>r.status===200});failedChecks.add(meta.status!==200);
  const params=new URLSearchParams({period:__ENV.K6_PERIOD||'MONTHLY'});
  if(__ENV.K6_CLASS_ID)params.set('classId',__ENV.K6_CLASS_ID);
  if(__ENV.K6_SUBJECT_ID)params.set('subjectId',__ENV.K6_SUBJECT_ID);
  if(__ENV.K6_CITY)params.set('city',__ENV.K6_CITY);
  const search=http.get(`${base}/api/teachers?${params.toString()}`,{tags:{flow:'teacher-search'}});
  check(search,{'teacher search 200':r=>r.status===200});failedChecks.add(search.status!==200);
  if(__ENV.K6_TEACHER_ID){const detail=http.get(`${base}/api/teachers/${__ENV.K6_TEACHER_ID}`,{tags:{flow:'teacher-detail'}});check(detail,{'teacher detail 200':r=>r.status===200||r.status===404});failedChecks.add(detail.status!==200&&detail.status!==404);}
  sleep(1+Math.random()*2);
}
