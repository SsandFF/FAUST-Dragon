// Read-only Windows accessibility bridge for the official desktop Codex window.
// MIT; menu recognition adapted from gpt-niang-usage-windows-forms v1.1.0.
// No keystrokes, clicks, screenshots, conversations, window titles or account records.
using System;
using System.Text;
using System.Text.RegularExpressions;
using System.Web.Script.Serialization;
using System.Runtime.InteropServices;
using System.Linq;
using System.Collections.Generic;
using System.Windows.Automation;
using System.Threading;
using System.Diagnostics;

namespace DragonMuse {
  static class Desktop {
    delegate bool Walk(IntPtr w, IntPtr arg);
    [DllImport("user32.dll")] static extern bool EnumWindows(Walk next, IntPtr p);
    [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr w);
    [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr w);
    [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr w,out uint id);
    [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern int GetClassName(IntPtr w,StringBuilder name,int max);
    [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr w,out Rect rect);
    [StructLayout(LayoutKind.Sequential)] struct Rect {public int l,t,r,b;}
    static readonly Regex codexApp = new Regex(@"\\WindowsApps\\OpenAI\.Codex_[\w.]+\\app\\(?:ChatGPT|Codex)\.exe$",RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);
    static bool Eligible(IntPtr w,HashSet<uint> hosts) {
      if(!IsWindowVisible(w))return false;
      uint id; GetWindowThreadProcessId(w,out id); if(!hosts.Contains(id))return false;
      var cls=new StringBuilder(128); GetClassName(w,cls,128);
      if(!cls.ToString().StartsWith("Chrome_WidgetWin",StringComparison.Ordinal))return false;
      Rect rc; return GetWindowRect(w,out rc) && (IsIconic(w) || (rc.r-rc.l>360 && rc.b-rc.t>260));
    }
    public static IntPtr Select(IntPtr preferred) {
      HashSet<uint> hosts=new HashSet<uint>();
      foreach(string name in new[]{"ChatGPT","Codex"})foreach(Process p in Process.GetProcessesByName(name)){
        using(p){try{if(codexApp.IsMatch(p.MainModule.FileName))hosts.Add((uint)p.Id);}catch{}}
      }
      IntPtr front=GetForegroundWindow();
      List<IntPtr> all=new List<IntPtr>();
      if(hosts.Count==0)return IntPtr.Zero;
      EnumWindows(delegate(IntPtr w,IntPtr unused){if(Eligible(w,hosts))all.Add(w);return true;},IntPtr.Zero);
      if(all.Contains(front))return front;
      if(all.Contains(preferred)&&!IsIconic(preferred))return preferred;
      foreach(var h in all)if(!IsIconic(h))return h;
      return all.FirstOrDefault();
    }
  }
  class Sample {
    public string state="unavailable", effort=null, speed=null, via=null;
    public bool menu=false;
    public long scan=0;
    public string model=null, task=null, tab=null, threadId=null;
  }
  class Reader {
    static Condition Type(ControlType t){return new PropertyCondition(AutomationElement.ControlTypeProperty,t);}
    static Condition Name(string s){return new PropertyCondition(AutomationElement.NameProperty,s);}
    static Condition Any(params Condition[] c){return new OrCondition(c);}
    static readonly Condition EffortMenu=new AndCondition(Type(ControlType.Menu),Any(
      Name("选择推理强度"),Name("选择思考强度"),Name("推理强度"),Name("思考强度"),Name("Select effort"),Name("Select reasoning effort"),Name("Reasoning effort"),Name("Thinking effort")));
    static readonly string[] SpeedTitles={"速度","选择速度","模型速度","响应速度","Speed","Select speed","Response speed"};
    static readonly Condition Menus=Any(EffortMenu,new AndCondition(Type(ControlType.Menu),Any(SpeedTitles.Select(Name).ToArray())));
    static readonly Condition Slider=Type(ControlType.Slider);
    static readonly Condition Button=Type(ControlType.Button);
    static readonly Condition Choice=Any(Type(ControlType.MenuItem),Type(ControlType.RadioButton),Type(ControlType.CheckBox),Type(ControlType.ListItem));
    static readonly Condition SpeedLabels=Any(Name("1.5x"),Name("1.5×"),Name("1.5 倍速"),Name("1.5 倍"),Name("1.5x speed"),Name("快速模式"),Name("速度"),Name("Speed"),Name("Fast mode"),Name("快速"),Name("Fast"),Name("Standard"),Name("标准"),Name("常规"),Name("标准速度"),Name("Ultrafast"),Name("极速"),Name("1.5 倍速模式"),Name("1.5x 速度"),Name("1.5× 速度"));
    static readonly Regex Run=new Regex(@"^(?:停止|停止生成|停止响应|停止任务|中断当前轮次|Stop|Stop response|Stop generating|Stop turn|Stop streaming)$",RegexOptions.IgnoreCase);
    static readonly Regex Ready=new Regex(@"^(?:发送|发送消息|提交|Send|Send message|Send prompt)$",RegexOptions.IgnoreCase);
    static readonly Condition Tasks=Any(Name("停止"),Name("停止生成"),Name("停止响应"),Name("停止任务"),Name("中断当前轮次"),Name("Stop"),Name("Stop response"),Name("Stop generating"),Name("Stop turn"),Name("Stop streaming"),Name("发送"),Name("发送消息"),Name("提交"),Name("Send"),Name("Send message"),Name("Send prompt"));
    static readonly Condition SelectedTab=new AndCondition(Type(ControlType.TabItem),new PropertyCondition(SelectionItemPattern.IsSelectedProperty,true));
    static readonly string[] Approval={"仅本次允许","允许一次","仅允许一次","仅本次批准","批准一次","Approve once","Allow once","Approve this time"};
    static readonly string[] Pending={"等待审批","等待批准","Waiting for approval","Awaiting approval"};
    static readonly string[] Tools={"停止工具执行","取消工具调用","取消运行命令","停止执行命令","Stop running command","Cancel tool call","Stop tool execution","Interrupt command"};
    static readonly Condition ToolbarButtons=Any(
      new AndCondition(Button,Any(Tasks,new PropertyCondition(AutomationElement.IsExpandCollapsePatternAvailableProperty,true),
        SpeedLabels,Any(Approval.Concat(Tools).Concat(Pending).Select(Name).ToArray()))),
      new AndCondition(Type(ControlType.StatusBar),Any(Pending.Select(Name).ToArray())));
    IntPtr host=IntPtr.Zero;
    AutomationElement window,menu,slider,composer,speedButton,speedMenu;
    DateTime nextSearch=DateTime.MinValue,nextMenu=DateTime.MinValue,nextScan=DateTime.MinValue;
    public int buttonHits=0,speedHits=0;
    public bool active=false;
    bool lastMenu=false,wasMinimized=false;
    long scan=0;
    string tabKey=null,threadId=null,task=null;
    // Opaque tab keys are never used as thread IDs. Hashing with a volatile salt
    // only groups repeated observations within this one native reader process.
    static readonly string salt=Guid.NewGuid().ToString("N");
    static string Token(string raw){
      using(var h=System.Security.Cryptography.SHA256.Create()){
        return BitConverter.ToString(h.ComputeHash(Encoding.UTF8.GetBytes(salt+raw)),0,8).Replace("-","").ToLowerInvariant();
      }
    }
    void Scope(){
      tabKey=null;threadId=null;
      var tabs=window.FindAll(TreeScope.Descendants,SelectedTab);
      foreach(AutomationElement item in tabs){
        if(!Visible(item))continue;
        string key=item.Current.AutomationId??"";
        if(!key.StartsWith("app-shell-tab-",StringComparison.Ordinal))continue;
        if(tabKey!=null){tabKey=threadId=null;break;}
        tabKey=Token(host.ToString()+"|"+key);
        var match=Regex.Match(key,@"^app-shell-tab-(?:fullscreen-primary:)?(?:thread:|threads/)([0-9a-fA-F-]{36})$");
        Guid tid;
        if(match.Success&&Guid.TryParseExact(match.Groups[1].Value,"D",out tid))threadId=tid.ToString("D");
      }
    }
    static bool Visible(AutomationElement a){try{return a!=null&&!a.Current.IsOffscreen;}catch{return false;}}
    static string ReadSlider(AutomationElement el){
      if(!Visible(el))return null;
      object obj;
      if(el.TryGetCurrentPattern(ValuePattern.Pattern,out obj)){
        string stage=Signals.Label(((ValuePattern)obj).Current.Value);
        if(stage!=null)return stage;
      }
      var label=Signals.Label(el.Current.Name);
      if(label!=null)return label;
      if(el.TryGetCurrentPattern(RangeValuePattern.Pattern,out obj)){
        var range=((RangeValuePattern)obj).Current;
        return Signals.Range(range.Minimum,range.Maximum,range.Value);
      }
      return null;
    }
    static bool Selected(AutomationElement a){
      object p;
      if(a.TryGetCurrentPattern(SelectionItemPattern.Pattern,out p))return ((SelectionItemPattern)p).Current.IsSelected;
      if(a.TryGetCurrentPattern(TogglePattern.Pattern,out p))return ((TogglePattern)p).Current.ToggleState==ToggleState.On;
      return false;
    }
    static string ReadSpeed(AutomationElement b){
      if(!Visible(b))return null;
      string name=b.Current.Name;
      string s=Signals.Speed(name);
      if(s==null && Regex.IsMatch(name??"","^(?:[Ss]peed|速度|[Ff]ast|快速|1[.,]5)"))s=Signals.Speed(b.Current.HelpText);
      if(s==null)return null;
      object p;
      if(b.TryGetCurrentPattern(TogglePattern.Pattern,out p)){
        ToggleState t=((TogglePattern)p).Current.ToggleState;
        // A disabled Fast switch can also mean Ultrafast, or a third option.
        // Only a selected mode is evidence of which speed is in use.
        if(t!=ToggleState.On)return null;
      }
      return s;
    }
    void Refresh(bool minimized){
      task=tabKey=threadId=null;int running=0,idle=0,approve=0,tool=0,pending=0;
      if(!minimized)Scope();
      composer=null;speedButton=null;buttonHits=speedHits=0;
      var request=new CacheRequest();
      request.Add(AutomationElement.NameProperty);
      request.Add(AutomationElement.IsOffscreenProperty);
      request.TreeScope=TreeScope.Element;
      using(request.Activate()){
        foreach(AutomationElement b in window.FindAll(TreeScope.Descendants,ToolbarButtons)){
          if(!minimized && b.Cached.IsOffscreen)continue;
          string name=b.Cached.Name;
          if(Run.IsMatch(name??""))running++;else if(Ready.IsMatch(name??""))idle++;
          else if(Approval.Contains(name))approve++;
          else if(Tools.Contains(name))tool++;
          else if(Pending.Contains(name))pending++;
          if(Signals.Composer(name)!=null){
            buttonHits++;composer=b;
          }
          if(Signals.Speed(name)!=null || name=="Speed" || name=="速度"){
            speedHits++;speedButton=b;
          }
        }
      }
      if(buttonHits!=1)composer=null;
      if(composer!=null)task=Signals.Task(running,idle,approve,tool,pending);
      if(speedHits!=1)speedButton=null;
      if(composer!=null && speedButton!=null && !minimized){
        var a=composer.Current.BoundingRectangle;
        var b=speedButton.Current.BoundingRectangle;
        if(a.IsEmpty||b.IsEmpty||Math.Abs(a.Top-b.Top)>72||Math.Max(a.Left-b.Right,b.Left-a.Right)>440)speedButton=null;
      }
      ++scan;
    }
    public void Reset(){
      window=menu=slider=composer=speedButton=speedMenu=null;
      nextScan=nextSearch=nextMenu=DateTime.MinValue;
    }
    public Sample Scan(){
      var data=new Sample();
      DateTime now=DateTime.UtcNow;
      if(now>=nextSearch || (!active && host!=IntPtr.Zero && Desktop.GetForegroundWindow()==host)){
        var current=Desktop.Select(host);
        if(current!=host){Reset();host=current;}
        nextSearch=now.AddMilliseconds(host==IntPtr.Zero?2300:1250);
      }
      if(host==IntPtr.Zero){data.state="closed";active=false;return data;}
      active=host==Desktop.GetForegroundWindow();
      return ReadSurface(host,Desktop.IsIconic(host),now);
    }
    internal Sample ReadSurface(IntPtr handle,bool minimized,DateTime now){
      var data=new Sample();
      if(window==null)window=AutomationElement.FromHandle(handle);
      if(minimized){
        data.state="minimized";wasMinimized=true;
        if(now>=nextScan){
          Refresh(true);nextScan=now.AddSeconds(8);
        }
        if(composer!=null){
          data.model=Signals.Model(composer.Current.Name);
          data.effort=Signals.Composer(composer.Current.Name);
          if(data.effort!=null)data.via="minimized";
        }
        return data;
      }
      if(wasMinimized){nextScan=nextMenu=DateTime.MinValue;wasMinimized=false;}
      if(!Visible(menu) && !Visible(speedMenu) && now>=nextMenu){
        var item=window.FindFirst(TreeScope.Descendants,Menus);
        bool speed=item!=null&&SpeedTitles.Contains(item.Current.Name);
        menu=speed?null:item;speedMenu=speed?item:null;
        slider=null;nextMenu=now.AddMilliseconds(active?250:1350);
      }
      data.menu=Visible(speedMenu);
      if(Visible(menu)){
        data.menu=true;
        if(!Visible(slider))slider=menu.FindFirst(TreeScope.Descendants,Slider);
        data.effort=ReadSlider(slider);
        if(data.effort==null){
          foreach(AutomationElement a in menu.FindAll(TreeScope.Descendants,Choice)){
            if(!Visible(a)||!Selected(a))continue;
            var value=Signals.Label(a.Current.Name); if(value!=null){data.effort=value;break;}
          }
        }
        if(data.effort!=null)data.via="slider";
      }
      if(lastMenu!=data.menu){lastMenu=data.menu;nextScan=DateTime.MinValue;}
      if(now>=nextScan){
        Refresh(false);nextScan=now.AddMilliseconds(composer==null?1450:(active?1200:2750));
      }
      if(data.effort==null && Visible(composer)){
        data.effort=Signals.Composer(composer.Current.Name);
        if(data.effort!=null)data.via="composer";
      }
      if(Visible(composer))data.model=Signals.Model(composer.Current.Name);
      data.tab=tabKey;data.threadId=threadId;data.task=task;data.scan=scan;
      string visibleSpeed=ReadSpeed(speedButton);
      string suffix=Visible(composer)?Signals.SuffixSpeed(composer.Current.Name):null;
      data.speed=suffix??visibleSpeed;
      if(suffix!=null && visibleSpeed!=null && suffix.Replace("fast15","fast")!=visibleSpeed.Replace("fast15","fast"))data.speed=null;
      if(data.menu){
        var scope=Visible(speedMenu)?speedMenu:menu;
        int selected=0;
        foreach(AutomationElement option in scope.FindAll(TreeScope.Descendants,Any(Button,Choice))){
          if(!Visible(option))continue;
          string s=ReadSpeed(option);
          if(s!=null && Selected(option)){selected++;data.speed=s;}
        }
        if(selected>1)data.speed=null;
      }
      if(buttonHits>1){data.state="ambiguous";data.effort=data.speed=data.model=data.task=data.via=null;}
      else if(data.effort!=null)data.state="live";
      else data.state="no-label";
      return data;
    }
  }
  class Flow {
    static readonly JavaScriptSerializer json=new JavaScriptSerializer();
    static volatile bool quit=false;
    [MTAThread]
    static int Main(string[] args) {
      Console.OutputEncoding=new UTF8Encoding(false);
      bool once=args.Contains("--once");
      bool diag=args.Contains("--diagnose");
      if(args.Contains("--self-test"))return Checks.Run();
      if(!once && !diag) {
        var input=new Thread(new ThreadStart(delegate(){try{while(Console.ReadLine()!=null){}}catch{}quit=true;}));
        input.IsBackground=true; input.Start();
      }
      var reader=new Reader();
      string sent="";DateTime last=DateTime.MinValue;
      do{
        Sample s;
        try{s=reader.Scan();}catch(Exception e){reader.Reset();s=new Sample();s.state="unavailable";if(diag)Console.Error.WriteLine(e.GetType().Name);}
        string message=json.Serialize(s);
        if(message!=sent || (DateTime.UtcNow-last).TotalSeconds>=3){
          try{Console.WriteLine(message);Console.Out.Flush();}catch{return 0;}
          sent=message;last=DateTime.UtcNow;
        }
        if(diag)Console.WriteLine(json.Serialize(new{reader.active,reader.buttonHits,reader.speedHits}));
        if(once||diag)break;
        Thread.Sleep(s.menu?75:(s.state=="closed" || s.state=="minimized"?1100:reader.active?175:630));
      }while(!quit);
      return 0;
    }
  }
}
