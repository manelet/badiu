import { Link, type LinkProps } from "expo-router";
import type { ReactElement } from "react";
import { View } from "react-native";

// `Link.AppleZoom` is an alpha API. If it makes problems, return only the children in the last two components:
// iOS then opens the screen with the normal push, as Android and iOS 17 do.

/** A link whose photo grows into the next screen on iOS 18 and later. The child is what the user touches. */
export function ZoomLink({ href, children }: { href: LinkProps["href"]; children: ReactElement }) {
  return (
    <Link asChild href={href}>
      {children}
    </Link>
  );
}

/** The photo that grows. */
export function ZoomSource({ children }: { children: ReactElement }) {
  return <Link.AppleZoom>{children}</Link.AppleZoom>;
}

/** The place in the next screen where the photo arrives. */
export function ZoomTarget({ children }: { children: ReactElement }) {
  return (
    <Link.AppleZoomTarget>
      {/* The native view shows only one child. Without `collapsable`, React Native removes this wrapper. */}
      <View collapsable={false}>{children}</View>
    </Link.AppleZoomTarget>
  );
}
