import {slug} from "./tenant";
import axios from "axios";

const COMPRADOR_TOKEN_KEY = "@atletica-ti-client:token";

export const api = axios.create({
  timeout:15000,headers:{"X-Atletica-Slug":slug},baseURL: import.meta.env.VITE_API_URL,
});

api.interceptors.request.use(
  (config) => {
    const compradorToken = sessionStorage.getItem(COMPRADOR_TOKEN_KEY);

    if (compradorToken) {
      config.headers.Authorization = `Bearer ${compradorToken}`;
    }

    return config;
  },

  (error) => {
    return Promise.reject(error);
  },
);

api.interceptors.response.use(r=>r,error=>{
 if(error.response?.status===401 && error.config?.headers?.Authorization && !error.config.url?.endsWith("/logout")){
 sessionStorage.removeItem(COMPRADOR_TOKEN_KEY);sessionStorage.removeItem("@atletica-ti-client:user");
 if(location.pathname!=="/login"){sessionStorage.setItem("resume:"+slug,location.pathname+location.search);location.replace("/login")}
 }
 return Promise.reject(error)
})
