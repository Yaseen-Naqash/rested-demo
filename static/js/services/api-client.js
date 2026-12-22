import { mockApi } from './mock-api.js';

export const api = mockApi;

const reads = new Set(['search','memorial','totals','garden','offerings','draft','capsuleCount','listCapsules','farewell','legacy','dashboard']);

function csrfToken() {
  const hidden = document.querySelector('input[name=csrfmiddlewaretoken]')?.value;
  const meta = document.querySelector('meta[name=csrf-token]')?.content;
  const cookie = document.cookie.split('; ').find(part=>part.startsWith('csrftoken='))?.slice(10);
  return hidden || meta || (cookie ? decodeURIComponent(cookie) : '');
}

export function createFetchApi(endpoints, fetcher=fetch) {
  return Object.fromEntries(Object.keys(mockApi).map(operation=>[operation,async (...args)=>{
    const adapter = endpoints[operation];
    if (!adapter) throw new Error('این عملیات در دسترس نیست.');
    const {url,method=reads.has(operation)?'GET':'POST',body,signal} = adapter(...args);
    const address = new URL(url,location.href);
    if (address.origin!==location.origin) throw new Error('نشانی سرویس معتبر نیست.');
    const headers = {Accept:'application/json'};
    if (!['GET','HEAD','OPTIONS'].includes(method.toUpperCase())) {
      const token = csrfToken();
      if (token) headers['X-CSRFToken'] = token;
      if (body !== undefined) headers['Content-Type'] = 'application/json';
    }
    const response = await fetcher(address,{
      method,headers,credentials:'same-origin',signal,
      ...(body === undefined ? {} : {body:JSON.stringify(body)}),
    });
    if (response.status===204) return null;
    const type = response.headers.get('Content-Type') ?? '';
    const data = type.includes('application/json') ? await response.json() : null;
    if (!response.ok || data==null) throw new Error(data?.message || 'ارتباط با رستد انجام نشد. دوباره تلاش کن.');
    return data;
  }]));
}

