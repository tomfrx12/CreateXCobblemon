ClientEvents.loggedOut(event => {
  Java.loadClass('java.lang.System').exit(0)
})
