const KEY = "argus.itReset";

function read() {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

function store(value: boolean) {
  try {
    if (value) localStorage.setItem(KEY, "1");
    else localStorage.removeItem(KEY);
  } catch {
    return;
  }
}

let locked = false;
let resetByIt = read();

export const lockout = {
  locked: () => locked,
  lock() {
    locked = true;
    store(true);
  },
  unlock() {
    locked = false;
    store(false);
  },
  consumeReset() {
    const was = resetByIt;
    resetByIt = false;
    store(false);
    return was;
  },
};
