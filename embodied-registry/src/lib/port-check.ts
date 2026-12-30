export function checkPort(found:string,configured:string,error:string){
 const a=found.trim(), b=configured.trim();
 if(!a||!b)return "Enter both device paths first.";
 if(a!==b)return "Paths differ. Copy the exact current device name for the intended arm into the port argument. Check slashes, case and the final number. Confirm the device is still present before retrying.";
 if(/^\/dev\/tty\/(ACM|USB)\d+$/.test(a))return "Both paths have an unusual slash after tty. Check the current device listing again. A typical name is /dev/ttyACM0.";
 switch(error){
 case "missing":return "Device missing. List ports in the environment running LeRobot. A host device may be absent inside a container or VM. Recheck the number after reconnecting.";
 case "access":return "Access denied. Compare the device owner, group and permissions from ls -l with your active groups from id -nG. Ask the system administrator about serial access if needed.";
 case "busy":return "Device busy. Close your own serial monitor or duplicate LeRobot session and retry with only one client. Check which process owns the port before stopping anything.";
 case "response":return "If the serial port opened, check which arm and adapter you selected. Record the exact motor discovery error and compare the setup sequence with the SO-101 guide before changing IDs.";
 default:return "The strings match. That alone cannot prove the port opens. Look for the earliest underlying exception above the final connection error.";
 }
}
