# Roadmap

- [in progress] Retry missed direct, group, and call alert deliveries without added Cloud capacity; document iOS banner/sound limits

- [done] Distinct foreground ding and dial-tone alerts with consistent app gain; silence and sound regression checks passed; OS controls final volume and background sound
- [done] Reduce long-conversation rendering work without increasing Cloud capacity; sample-data browser check with 1,000 notes preserved reading position while typing
- [done] Align appearance, bell, silence, and logout in one horizontal row; verified at 390, 751, and 1280 pixels

- [done] Repair device registration: prompt from the tap, preserve registrations, check saved endpoints, report provider failures
- [done] Add per-device silence control for background alerts and in-app sounds; verified registration and restore with a test account
- [blocked: physical device and OS permission required] Verify locked-screen banners and sounds; muted volume cannot be overridden by a web app

- [in progress] Repair receiver access to every photo in an attachment stack
- [in progress] Restore normalized, chunked multi-video delivery with retryable drafts
- [in progress] Keep reading position stable during incoming notes and attachment loading

- [paused] Home-screen bookmark resilience across subdomain changes
- [paused, awaiting discussion] iMessage / real phone-number integration
- [done] Sign-in and light-mode defaults
- [done] Parallel uploads, notes list filter, mobile input bar, preview cleanup
- [done] Swipeable attachment stacks (scroll-snap carousel with dots)
