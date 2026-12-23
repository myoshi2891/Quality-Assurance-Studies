interface ModalClaim {
  readonly onPreempt: () => void;
}

let owner: ModalClaim | null = null;

/**
 * Make the caller the only active modal, dismissing the previous owner.
 *
 * @param onPreempt - Closes the caller without restoring focus when another modal takes over
 * @returns Releases the claim; does nothing once another modal has taken ownership
 */
export function claimModal(onPreempt: () => void): () => void {
  const claim: ModalClaim = { onPreempt };
  const previous = owner;
  owner = claim;
  previous?.onPreempt();
  return () => {
    if (owner === claim) owner = null;
  };
}
