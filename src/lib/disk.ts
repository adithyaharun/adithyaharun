const roll = () => 2 + Math.floor(Math.random() * 4);

let restarts = -1;
let threshold = roll();

export const disk = {
  failsNextBoot: () => restarts + 1 >= threshold,
  recordBoot(failed: boolean) {
    if (failed) {
      restarts = -1;
      threshold = roll();
    } else {
      restarts++;
    }
  },
};
