/** 1885 -> "1 885" with a no-break space, identical on server and client */
export const fmt = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
