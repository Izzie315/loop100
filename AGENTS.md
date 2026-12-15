<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- All direct and loop attachment deliveries use shared on-demand normalization and sequential chunked uploads, retaining drafts on failure and cleaning incomplete batches to avoid mobile memory pressure and orphaned files.
- Private attachment reads authorize every referenced path in both legacy media fields and attachment arrays against note participation or group membership; never make the bucket public to repair rendering.
- Conversation scrolling stays inside its own container and follows new content only when already near the bottom; media frames reserve space to prevent load-induced reading jumps.
- First-visit preferences use shared pure helpers with regression tests; saved appearance choices override the default.
- Keep push delivery in a server-only helper and verify device ownership for test alerts; private push credentials must not enter browser modules.
- Queue failed alert requests on the originating device and retry sequentially only under the originating account's session; never block note or call delivery on alerts.
- Notification silence is per-device, persisted for both the notification worker and foreground audio; unsubscribe that device when silenced because Safari cannot reliably honor silent banners, and register it again when restored; never claim web alerts can override operating-system volume, Focus, or permission settings.
- Index reactions per update, memoize attachment stacks, and skip offscreen row rendering with remembered intrinsic sizes in both conversation views to reduce local rendering work without additional Cloud capacity.
