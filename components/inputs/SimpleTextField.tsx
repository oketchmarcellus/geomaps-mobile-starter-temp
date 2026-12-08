import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
    StyleSheet,
    TextInput,
    TextInputProps,
    TouchableOpacity,
    useColorScheme,
    View
} from 'react-native';

// =========================================================================
// 📥 SELF-CONTAINED BOILERPLATE USAGE PRESET
// =========================================================================
//
// import React, { useState } from 'react';
// import SimpleTextField from './SimpleTextField';
//
// export default function FormLayer() {
//   const [password, setPassword] = useState('');
//   
//   return (
//     <SimpleTextField
//       label="User Secret Security Key Key Entry"
//       placeholder="Enter password..."
//       secureTextEntry={true}
//       value={password}
//       onChangeText={setPassword}
//     />
//   );
// }
// =========================================================================

export interface SimpleTextInputProps extends TextInputProps {
  /** Label identifier descriptor string utilized for accessible system descriptors */
  label: string;
}

const SimpleTextField = ({ label, secureTextEntry, ...rest }: SimpleTextInputProps) => {
  const theme = (useColorScheme() ?? 'light') as 'light' | 'dark';
  const activeTextColor = theme === 'dark' ? '#FFFFFF' : '#000000';
  const showPassIconColor = theme === 'dark' ? '#AAAAAA' : '#666666';

  // Local state initialized by incoming configuration flags to track visibility toggle layouts
  const [passwordHidden, setPasswordHidden] = useState(secureTextEntry);

  return (
    <View style={styles.container}>
      <TextInput
        style={[styles.input, { color: activeTextColor }]}
        secureTextEntry={passwordHidden}
        {...rest} // Dynamic pass-through mapping values, placeholders, autoCapitalize traits cleanly
      />
      
      {/* Conditionally display eye icons overlay arrays ONLY if element is marked secureTextEntry */}
      {secureTextEntry && (
        <TouchableOpacity 
          style={styles.iconContainer} 
          onPress={() => setPasswordHidden(!passwordHidden)}
          activeOpacity={0.7}
        >
          <Ionicons 
            name={passwordHidden ? "eye-off-outline" : "eye-outline"} 
            size={20} 
            color={showPassIconColor} 
          />
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    position: 'relative', // Enables child components to anchor absolute layouts precisely
    justifyContent: 'center',
  },
  input: {
    alignSelf: 'stretch',
    borderWidth: 1,
    borderColor: '#CCCCCC',
    borderRadius: 5,
    padding: 10,
    marginVertical: 10,
    textAlign: 'center', // Aligns entries cleanly along center line thresholds
    paddingRight: 45,    // Buffer space preserving room so text never slides behind icons
  },
  iconContainer: {
    position: 'absolute',
    right: 15,
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
});

export default SimpleTextField;