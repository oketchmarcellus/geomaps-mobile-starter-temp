import Svg, { Path } from 'react-native-svg';

interface GoogleIconProps {
  size?: number;
}

export default function GoogleIcon({ size = 18 }: GoogleIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      {/* Red - Top Arc */}
      <Path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      {/* Blue - Right Block & Main Arm */}
      <Path
        fill="#4285F4"
        d="M46.5 24c0-1.61-.15-3.16-.42-4.69H24v8.88h12.62c-.54 2.85-2.16 5.27-4.58 6.89l7.13 5.53C43.34 36.33 46.5 30.74 46.5 24z"
      />
      {/* Yellow - Left Arc Baseline */}
      <Path
        fill="#FBBC05"
        d="M10.54 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.98-6.19z"
      />
      {/* Green - Bottom Arc */}
      <Path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.13-5.53c-1.97 1.32-4.5 2.11-8.76 2.11-6.26 0-11.57-4.22-13.46-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </Svg>
  );
}
