// Tells the pet how busy the PC is, when a window opens and when something is full screen.
// It reports amounts and positions only. It cannot see WHICH keys are pressed (only that some input happened that
// was not the mouse), and it reads no window titles, files or websites. Nothing is saved or sent anywhere.
// Lines: N l t r b = new window, F l t r b = full screen, A keys mouse cpu sound frozen online = the last second.
using System; using System.Collections.Generic; using System.Runtime.InteropServices; using System.Text; using System.Threading; using System.Diagnostics; using System.Windows.Forms;
class Watcher {
  delegate bool EnumProc(IntPtr h, IntPtr l);
  [StructLayout(LayoutKind.Sequential)] struct RECT { public int L, T, R, B; }
  [StructLayout(LayoutKind.Sequential)] struct MI { public int size; public RECT mon, work; public uint flags; }
  [DllImport("user32.dll")] static extern bool EnumWindows(EnumProc p, IntPtr l);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
  [DllImport("user32.dll")] static extern int GetWindowTextLength(IntPtr h);
  [DllImport("user32.dll")] static extern int GetWindowLong(IntPtr h, int i);
  [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] static extern IntPtr MonitorFromWindow(IntPtr h, uint f);
  [DllImport("user32.dll")] static extern bool GetMonitorInfo(IntPtr m, ref MI i);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetClassName(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
  [DllImport("dwmapi.dll")] static extern int DwmGetWindowAttribute(IntPtr h, int a, out int v, int s);
  [StructLayout(LayoutKind.Sequential)] struct LII { public int size; public uint time; }
  [StructLayout(LayoutKind.Sequential)] struct RID { public ushort page, usage; public uint flags; public IntPtr wnd; }
  [DllImport("user32.dll")] static extern bool GetLastInputInfo(ref LII i);
  [DllImport("user32.dll")] static extern bool RegisterRawInputDevices(RID[] d, uint n, uint size);
  [DllImport("user32.dll")] static extern bool IsHungAppWindow(IntPtr h);
  [DllImport("kernel32.dll")] static extern bool GetSystemTimes(out long idle, out long kernel, out long user);

  // ---- how much input: the mouse announces itself, anything else counts as typing
  static int keys, mouse, lastMouse = Environment.TickCount - 9999;
  class Ear : NativeWindow {
    public Ear() { CreateHandle(new CreateParams()); RegisterRawInputDevices(new[] { new RID { page = 1, usage = 2, flags = 0x100, wnd = Handle } }, 1, (uint)Marshal.SizeOf(typeof(RID))); }
    protected override void WndProc(ref Message m) { if (m.Msg == 0xFF) { lastMouse = Environment.TickCount; Interlocked.Increment(ref mouse); } base.WndProc(ref m); }
  }
  static void Count() {
    var i = new LII(); i.size = Marshal.SizeOf(typeof(LII)); uint old = 0; var wait = new Queue<int>();
    while (true) {
      if (GetLastInputInfo(ref i) && i.time != old) { if (old != 0) wait.Enqueue((int)i.time); old = i.time; }
      while (wait.Count > 0 && Environment.TickCount - wait.Peek() > 60) { int t = wait.Dequeue(); if (lastMouse - t < -30) Interlocked.Increment(ref keys); }
      Thread.Sleep(12);
    }
  }
  static void Back(ThreadStart f) { var t = new Thread(f); t.IsBackground = true; t.SetApartmentState(ApartmentState.STA); t.Start(); }

  // ---- is any program playing sound (the pet's own sound does not count)
  [ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class DevEnum { }
  [ComImport, Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IDevEnum { [PreserveSig] int All(int f, int m, out IntPtr c); [PreserveSig] int Default(int flow, int role, out IDev d); }
  [ComImport, Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IDev { [PreserveSig] int Activate(ref Guid id, int ctx, IntPtr p, [MarshalAs(UnmanagedType.IUnknown)] out object o); }
  [ComImport, Guid("77AA99A0-1BD6-484F-8BC7-2C654C9A9B6F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IMan { [PreserveSig] int A(IntPtr g, int f, out IntPtr c); [PreserveSig] int B(IntPtr g, int f, out IntPtr c); [PreserveSig] int List(out IList l); }
  [ComImport, Guid("E2F5BB11-0570-40CA-ACDD-3AA01277DEE8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IList { [PreserveSig] int Count(out int n); [PreserveSig] int Get(int i, out ICtl c); }
  [ComImport, Guid("BFB7FF88-7239-4FC9-8FA2-07C950BE9C6D"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface ICtl {
    [PreserveSig] int GetState(out int s); [PreserveSig] int a(out IntPtr p); [PreserveSig] int b(IntPtr p, IntPtr g); [PreserveSig] int c(out IntPtr p); [PreserveSig] int d(IntPtr p, IntPtr g); [PreserveSig] int e(out Guid g); [PreserveSig] int f(IntPtr p, IntPtr g); [PreserveSig] int g(IntPtr p); [PreserveSig] int h(IntPtr p);
    [PreserveSig] int i(out IntPtr p); [PreserveSig] int j(out IntPtr p); [PreserveSig] int Pid(out uint pid); }
  [ComImport, Guid("C02216F6-8C67-4B5B-9D00-D008E73E0064"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IMeter { [PreserveSig] int Peak(out float p); }
  static string me = "";
  static bool Sound() {
    try {
      IDev d; if (((IDevEnum)new DevEnum()).Default(0, 1, out d) != 0) return false; var id = typeof(IMan).GUID; object o; if (d.Activate(ref id, 23, IntPtr.Zero, out o) != 0) return false;
      IList l; ((IMan)o).List(out l); int n; l.Count(out n);
      for (int i = 0; i < n; i++) {
        ICtl c; int s; float p; uint pid; if (l.Get(i, out c) != 0 || c.GetState(out s) != 0 || s != 1) continue; ((IMeter)c).Peak(out p); if (p < 0.004f) continue;
        c.Pid(out pid); try { if (pid == 0 || Process.GetProcessById((int)pid).ProcessName == me) continue; } catch { } return true;
      }
    } catch { } return false;
  }
  static object net; static bool Online() {
    try { if (net == null) net = Activator.CreateInstance(Type.GetTypeFromCLSID(new Guid("DCB00C01-570F-4A9B-8D69-199FDBA5723B"))); return (bool)net.GetType().InvokeMember("IsConnectedToInternet", System.Reflection.BindingFlags.GetProperty, null, net, null); } catch { return true; }
  }
  static void Main(string[] a) {
    uint own = a.Length > 0 ? uint.Parse(a[0]) : 0; SetProcessDPIAware();
    var end = new Thread(() => { while (Console.In.Read() >= 0) { } Environment.Exit(0); }); end.IsBackground = true; end.Start();
    try { me = Process.GetProcessById((int)own).ProcessName; } catch { }
    Back(() => { var ear = new Ear(); Application.Run(); GC.KeepAlive(ear); }); Back(Count);
    long i0, k0, u0, i1, k1, u1; GetSystemTimes(out i0, out k0, out u0); int next = Environment.TickCount + 1000;
    HashSet<IntPtr> seen = null; string lastFull = null;
    while (true) {
      var now = new HashSet<IntPtr>(); IntPtr fresh = IntPtr.Zero;
      EnumWindows((h, l) => {
        uint pid; GetWindowThreadProcessId(h, out pid);
        if (pid == own || !IsWindowVisible(h) || GetWindowTextLength(h) == 0 || (GetWindowLong(h, -20) & 0x80) != 0) return true;
        int cloak; if (DwmGetWindowAttribute(h, 14, out cloak, 4) == 0 && cloak != 0) return true;
        now.Add(h); if (seen != null && !seen.Contains(h) && !IsIconic(h)) fresh = h; return true;
      }, IntPtr.Zero);
      seen = now; RECT r;
      if (fresh != IntPtr.Zero && GetWindowRect(fresh, out r) && r.R - r.L > 200 && r.B - r.T > 120) Say("N", r);
      string full = "F"; IntPtr f = GetForegroundWindow(); uint fp; GetWindowThreadProcessId(f, out fp);
      if (f != IntPtr.Zero && fp != own && GetWindowRect(f, out r)) {
        var sb = new StringBuilder(64); GetClassName(f, sb, 64); string c = sb.ToString();
        var mi = new MI(); mi.size = Marshal.SizeOf(typeof(MI)); GetMonitorInfo(MonitorFromWindow(f, 2), ref mi);
        bool covers = r.L <= mi.mon.L && r.T <= mi.mon.T && r.R >= mi.mon.R && r.B >= mi.mon.B, caption = (GetWindowLong(f, -16) & 0xC00000) == 0xC00000;
        if (covers && !caption && c != "Progman" && c != "WorkerW" && c != "Windows.UI.Core.CoreWindow" && c != "XamlExplorerHostIslandWindow" && c != "MultitaskingViewFrame")
          full = "F " + mi.mon.L + " " + mi.mon.T + " " + mi.mon.R + " " + mi.mon.B;
      }
      if (full != lastFull) { lastFull = full; Console.WriteLine(full); Console.Out.Flush(); }
      GetSystemTimes(out i1, out k1, out u1); long all = k1 - k0 + u1 - u0; int cpu = all > 0 ? (int)(100 - 100 * (i1 - i0) / all) : 0; i0 = i1; k0 = k1; u0 = u1;
      bool hung = f != IntPtr.Zero && fp != own && IsHungAppWindow(f);
      Console.WriteLine("A " + (Interlocked.Exchange(ref keys, 0) + 1) / 2 + " " + Interlocked.Exchange(ref mouse, 0) + " " + cpu + " " + (Sound() ? 1 : 0) + " " + (hung ? 1 : 0) + " " + (Online() ? 1 : 0)); Console.Out.Flush();
      int rest = next - Environment.TickCount; next = rest < -2000 ? Environment.TickCount + 1000 : next + 1000; if (rest > 0) Thread.Sleep(rest);
    }
  }
  static void Say(string k, RECT r) { Console.WriteLine(k + " " + r.L + " " + r.T + " " + r.R + " " + r.B); Console.Out.Flush(); }
}
