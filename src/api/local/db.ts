import type { Project } from "../contracts";

const LOCAL_STORE_KEY = "planning-app-store";

type Data = {
  projects: Project[];
};

type Db = {
  data: Data;
  error: Error | null;
  update: () => void;
};

export const initDB = (): Db => {
  const json = localStorage.getItem(LOCAL_STORE_KEY);

  const data = json
    ? JSON.parse(json)
    : {
        projects: [],
      };

  if (!json) {
    localStorage.setItem(LOCAL_STORE_KEY, JSON.stringify(data));
  }

  return {
    data,
    error: null,
    update: () => {
      localStorage.setItem(LOCAL_STORE_KEY, JSON.stringify(data));
    },
  };
};
