import { useEffect } from "react";
import { useWaitForTransactionReceipt, useWriteContract } from "wagmi";

/** writeContract + busy until wallet signs and tx confirms (or fails). */
export function useWriteBusy() {
  const { writeContract, isPending, data: hash, reset, error, isError } = useWriteContract();
  const {
    isLoading: isConfirming,
    isSuccess,
    isError: isReceiptError,
  } = useWaitForTransactionReceipt({ hash });

  const busy = isPending || Boolean(hash && isConfirming);

  useEffect(() => {
    if (isSuccess || isError || isReceiptError) {
      const t = setTimeout(() => reset(), 400);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [isSuccess, isError, isReceiptError, reset]);

  return {
    writeContract,
    busy,
    isPending,
    isConfirming,
    hash,
    error,
    reset,
  };
}
