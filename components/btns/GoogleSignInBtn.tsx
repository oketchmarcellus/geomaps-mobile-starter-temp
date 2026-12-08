import { StyleSheet, Text, TouchableOpacity, ViewStyle } from 'react-native';

// 📥 CUSTOM APPLICATION VECTOR ICON IMPORT
import GoogleIcon from '@/components/svgs/GoogleIcon';

// =========================================================================
// 📥 SELF-CONTAINED BOILERPLATE USAGE PRESET
// =========================================================================
//
// import GoogleSignInBtn from './GoogleSignInBtn';
//
// export default function QuickAuthView() {
//   const handleAuthTrigger = async () => {
//     console.log("Initiating Google Sign-In OAuth handshake...");
//   };
//
//   return (
//     <GoogleSignInBtn onPress={handleAuthTrigger} />
//   );
// }
// =========================================================================

interface GoogleSignInBtnProps {
  /** Async or standard callback function triggered when the user taps the button */
  onPress: () => void | Promise<void>;
  /** Optional style override property parameters for customized dashboard placement layouts */
  style?: ViewStyle;
}

const GoogleSignInBtn = ({ onPress, style }: GoogleSignInBtnProps) => {
  return (
    <TouchableOpacity 
      style={[styles.googleBtn, style]} 
      onPress={onPress}
      activeOpacity={0.8}
    >
      <GoogleIcon size={20} /> 
      <Text style={styles.googleBtnText}>Continue with Google</Text>
    </TouchableOpacity>
  );
};

export default GoogleSignInBtn;

const styles = StyleSheet.create({
  googleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderColor: '#CCCCCC',
    borderWidth: 1,
    borderRadius: 5,
    paddingVertical: 12,
    paddingHorizontal: 24,
    width: '100%',
    marginTop: 10,
    marginVertical: 10,
    
    // 🤖 Native elevation shadow engine layout maps for Android systems
    elevation: 3,

    // 🍏 Shadow layout boundary specifications for iOS devices
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1.41,
  },
  googleBtnText: {
    color: '#1F1F1F',
    fontSize: 16,
    fontWeight: '600',
    marginHorizontal: 10,
  }
});