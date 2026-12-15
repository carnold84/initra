import type { Project } from "../contracts";

const LOCAL_STORE_KEY = "planning-app-store";

type Data = {
  projects: Project[];
};

type Db = {
  data: Data;
  error: Error | null;
  update: (data: Data) => void;
};

const updateData = (data: Data) => {
  localStorage.setItem(LOCAL_STORE_KEY, JSON.stringify(data));

  return data;
};

export const initDB = (): Db => {
  const data = localStorage.getItem(LOCAL_STORE_KEY);

  if (data) {
    return {
      data: JSON.parse(data),
      error: null,
      update: updateData,
    };
  }

  const defaultData: Data = {
    projects: [],
  };

  localStorage.setItem(LOCAL_STORE_KEY, JSON.stringify(defaultData));

  return {
    data: defaultData,
    error: null,
    update: updateData,
  };
};
